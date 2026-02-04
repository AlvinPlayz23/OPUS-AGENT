import "dotenv/config";
import { createServer } from "node:net";
import { networkInterfaces } from "node:os";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import cors from "cors";
import express from "express";
import { createOrchestratorAgent } from "./agents/index.js";
import { createLLM } from "./llm.js";
import { SessionManager } from "./sessions/manager.js";
async function loadConfig() {
    try {
        const configPath = path.join(os.homedir(), ".opus", "config.json");
        const content = await fs.readFile(configPath, "utf-8");
        return JSON.parse(content);
    }
    catch {
        return {};
    }
}
const config = await loadConfig();
const app = express();
const sessionManager = new SessionManager();
// Middleware
app.use(cors());
app.use(express.json());
// Store SSE connections
const sseConnections = new Map();
// Helper to send SSE event
function sendSSE(sessionId, event) {
    const res = sseConnections.get(sessionId);
    if (res) {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
}
// Health check endpoint
app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});
// SSE endpoint for clients to connect
app.get("/events/:sessionId", async (req, res) => {
    const sessionId = req.params.sessionId;
    // Verify session exists
    const session = await sessionManager.getSession(sessionId);
    if (!session) {
        res.status(404).json({ error: "Session not found" });
        return;
    }
    // Set up SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no"); // Disable nginx buffering
    // Store connection
    sseConnections.set(sessionId, res);
    // Send initial connection event
    const connectEvent = {
        type: "status",
        data: { status: "connected", sessionId },
        timestamp: new Date().toISOString(),
    };
    res.write(`data: ${JSON.stringify(connectEvent)}\n\n`);
    // Send current session state
    const stateEvent = {
        type: "message",
        data: { messages: session.messages },
        timestamp: new Date().toISOString(),
    };
    res.write(`data: ${JSON.stringify(stateEvent)}\n\n`);
    // Handle client disconnect
    req.on("close", () => {
        sseConnections.delete(sessionId);
    });
});
// Create a new session
app.post("/sessions", async (req, res) => {
    try {
        const { cwd } = req.body;
        const session = await sessionManager.createSession(cwd || process.cwd());
        res.json({ sessionId: session.id, session });
    }
    catch (error) {
        res.status(500).json({
            error: error instanceof Error ? error.message : "Failed to create session",
        });
    }
});
// Get session by ID
app.get("/sessions/:sessionId", async (req, res) => {
    try {
        const sessionId = req.params.sessionId;
        const session = await sessionManager.getSession(sessionId);
        if (!session) {
            res.status(404).json({ error: "Session not found" });
            return;
        }
        res.json(session);
    }
    catch (error) {
        res.status(500).json({
            error: error instanceof Error ? error.message : "Failed to get session",
        });
    }
});
// List all sessions
app.get("/sessions", async (_req, res) => {
    try {
        const sessions = await sessionManager.listSessions();
        res.json({ sessions });
    }
    catch (error) {
        res.status(500).json({
            error: error instanceof Error ? error.message : "Failed to list sessions",
        });
    }
});
// Chat endpoint
app.post("/chat", async (req, res) => {
    const { message, sessionId } = req.body;
    if (!message) {
        res.status(400).json({ error: "Message is required" });
        return;
    }
    try {
        // Get or create session
        let session;
        if (sessionId) {
            const existing = await sessionManager.getSession(sessionId);
            if (!existing) {
                res.status(404).json({ error: "Session not found" });
                return;
            }
            session = existing;
        }
        else {
            session = await sessionManager.createSession(process.cwd());
        }
        // Add user message
        const userMessage = {
            id: `${Date.now()}_user`,
            role: "user",
            content: message,
            timestamp: new Date().toLocaleTimeString(),
        };
        await sessionManager.addMessage(session.id, userMessage);
        // Send user message to client
        sendSSE(session.id, {
            type: "message",
            data: userMessage,
            timestamp: new Date().toISOString(),
        });
        // Update status
        await sessionManager.updateStatus(session.id, "thinking");
        sendSSE(session.id, {
            type: "status",
            data: { status: "thinking" },
            timestamp: new Date().toISOString(),
        });
        // Get API key from environment or config
        const apiKey = process.env.OPENAI_API_KEY || config.apiKey;
        if (!apiKey) {
            throw new Error("No API key found. Set OPENAI_API_KEY environment variable or run 'bun run setup'");
        }
        // Create LLM and orchestrator
        const provider = config.provider || "openai";
        const model = createLLM({
            provider,
            model: process.env.OPUS_MODEL || config.model || "gpt-4",
            apiKey,
            baseUrl: config.baseUrl,
        });
        const orchestrator = createOrchestratorAgent({
            model,
            cwd: session.cwd,
            maxSteps: Number.parseInt(process.env.OPUS_MAX_STEPS || "50"),
            onAgentSpawn: (agentType, task) => {
                const agentUpdate = {
                    type: agentType,
                    status: "running",
                    task,
                };
                sessionManager.updateAgents(session.id, [agentUpdate]);
                sendSSE(session.id, {
                    type: "agent",
                    data: agentUpdate,
                    timestamp: new Date().toISOString(),
                });
            },
            onAgentComplete: (agentType, result) => {
                const agentUpdate = {
                    type: agentType,
                    status: "completed",
                };
                sessionManager.updateAgents(session.id, []);
                sendSSE(session.id, {
                    type: "agent",
                    data: agentUpdate,
                    timestamp: new Date().toISOString(),
                });
            },
        });
        // Generate response
        const result = await orchestrator.generate({
            prompt: message,
            onStepFinish: (step) => {
                if (step.usage) {
                    const tokenCount = step.usage.totalTokens ?? 0;
                    sessionManager.updateTokens(session.id, tokenCount);
                    sendSSE(session.id, {
                        type: "token",
                        data: { tokens: tokenCount },
                        timestamp: new Date().toISOString(),
                    });
                }
                if (step.toolCalls && step.toolCalls.length > 0) {
                    for (const toolCall of step.toolCalls) {
                        sendSSE(session.id, {
                            type: "tool",
                            data: {
                                toolName: toolCall.toolName,
                                input: toolCall.input,
                            },
                            timestamp: new Date().toISOString(),
                        });
                    }
                }
            },
        });
        // Add assistant message
        const assistantMessage = {
            id: `${Date.now()}_assistant`,
            role: "assistant",
            content: result.text,
            timestamp: new Date().toLocaleTimeString(),
        };
        await sessionManager.addMessage(session.id, assistantMessage);
        // Send assistant message
        sendSSE(session.id, {
            type: "message",
            data: assistantMessage,
            timestamp: new Date().toISOString(),
        });
        // Update status to ready
        await sessionManager.updateStatus(session.id, "ready");
        sendSSE(session.id, {
            type: "status",
            data: { status: "ready" },
            timestamp: new Date().toISOString(),
        });
        // Send completion event
        sendSSE(session.id, {
            type: "complete",
            data: { finishReason: result.finishReason },
            timestamp: new Date().toISOString(),
        });
        res.json({
            sessionId: session.id,
            message: assistantMessage,
        });
    }
    catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        // Send error via SSE if we have a session
        if (sessionId) {
            sendSSE(sessionId, {
                type: "error",
                data: { error: errorMessage },
                timestamp: new Date().toISOString(),
            });
            await sessionManager.updateStatus(sessionId, "error");
        }
        res.status(500).json({ error: errorMessage });
    }
});
// Find available port
async function findAvailablePort(startPort, endPort) {
    for (let port = startPort; port <= endPort; port++) {
        try {
            await new Promise((resolve, reject) => {
                const server = createServer();
                server.listen(port, "127.0.0.1", () => {
                    server.close(() => resolve());
                });
                server.on("error", reject);
            });
            return port;
        }
        catch {
            // Port is in use, try next
        }
    }
    throw new Error(`No available ports between ${startPort} and ${endPort}`);
}
// Get local IP address
function getLocalIP() {
    const nets = networkInterfaces();
    for (const name of Object.keys(nets)) {
        for (const net of nets[name] || []) {
            // Skip internal and non-IPv4 addresses
            if (!net.internal && net.family === "IPv4") {
                return net.address;
            }
        }
    }
    return "127.0.0.1";
}
// Start server
async function main() {
    const port = await findAvailablePort(7373, 7399);
    const host = "127.0.0.1";
    // Import modules for port file
    const fs = await import("node:fs/promises");
    const os = await import("node:os");
    const path = await import("node:path");
    app.listen(port, host, async () => {
        console.log(`🚀 Opus Server running on http://${host}:${port}`);
        console.log(`📡 Health check: http://${host}:${port}/health`);
        // Write port to a file for client discovery
        const portFile = path.join(os.homedir(), ".opus", "server.port");
        await fs.mkdir(path.dirname(portFile), { recursive: true });
        await fs.writeFile(portFile, port.toString(), "utf-8");
    });
}
main().catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map