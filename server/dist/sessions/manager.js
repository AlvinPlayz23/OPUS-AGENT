import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const SESSIONS_DIR = path.join(os.homedir(), ".opus", "sessions");
export class SessionManager {
    sessions = new Map();
    async createSession(cwd) {
        const now = new Date();
        const dateStr = now.toISOString().split("T")[0];
        const id = `session-${randomBytes(4).toString("hex")}`;
        const session = {
            id,
            createdAt: now.toISOString(),
            updatedAt: now.toISOString(),
            messages: [],
            activeAgents: [],
            status: "ready",
            cwd,
        };
        this.sessions.set(id, session);
        await this.saveSession(session, dateStr);
        return session;
    }
    async getSession(id) {
        // Try memory first
        let session = this.sessions.get(id);
        if (session)
            return session;
        // Try to load from disk
        session = await this.loadSession(id);
        if (session) {
            this.sessions.set(id, session);
        }
        return session;
    }
    async addMessage(sessionId, message) {
        const session = await this.getSession(sessionId);
        if (!session)
            throw new Error(`Session not found: ${sessionId}`);
        session.messages.push(message);
        session.updatedAt = new Date().toISOString();
        const dateStr = session.createdAt.split("T")[0];
        await this.saveSession(session, dateStr);
    }
    async updateAgents(sessionId, agents) {
        const session = await this.getSession(sessionId);
        if (!session)
            throw new Error(`Session not found: ${sessionId}`);
        session.activeAgents = agents;
        session.updatedAt = new Date().toISOString();
        const dateStr = session.createdAt.split("T")[0];
        await this.saveSession(session, dateStr);
    }
    async updateStatus(sessionId, status) {
        const session = await this.getSession(sessionId);
        if (!session)
            throw new Error(`Session not found: ${sessionId}`);
        session.status = status;
        session.updatedAt = new Date().toISOString();
        const dateStr = session.createdAt.split("T")[0];
        await this.saveSession(session, dateStr);
    }
    async updateTokens(sessionId, tokens) {
        const session = await this.getSession(sessionId);
        if (!session)
            throw new Error(`Session not found: ${sessionId}`);
        session.tokens = (session.tokens || 0) + tokens;
        session.updatedAt = new Date().toISOString();
        const dateStr = session.createdAt.split("T")[0];
        await this.saveSession(session, dateStr);
    }
    async saveSession(session, dateStr) {
        const sessionDir = path.join(SESSIONS_DIR, dateStr);
        await fs.mkdir(sessionDir, { recursive: true });
        const filePath = path.join(sessionDir, `${session.id}.json`);
        await fs.writeFile(filePath, JSON.stringify(session, null, 2), "utf-8");
    }
    async loadSession(id) {
        try {
            // Find the session file across all date directories
            const entries = await fs.readdir(SESSIONS_DIR, { withFileTypes: true });
            for (const entry of entries) {
                if (entry.isDirectory()) {
                    const filePath = path.join(SESSIONS_DIR, entry.name, `${id}.json`);
                    try {
                        const content = await fs.readFile(filePath, "utf-8");
                        return JSON.parse(content);
                    }
                    catch {
                        // File doesn't exist in this directory, continue
                    }
                }
            }
        }
        catch {
            // Sessions directory doesn't exist
        }
        return undefined;
    }
    async listSessions(dateStr) {
        const sessions = [];
        try {
            if (dateStr) {
                const sessionDir = path.join(SESSIONS_DIR, dateStr);
                const files = await fs.readdir(sessionDir);
                for (const file of files) {
                    if (file.endsWith(".json")) {
                        const content = await fs.readFile(path.join(sessionDir, file), "utf-8");
                        sessions.push(JSON.parse(content));
                    }
                }
            }
            else {
                const entries = await fs.readdir(SESSIONS_DIR, { withFileTypes: true });
                for (const entry of entries) {
                    if (entry.isDirectory()) {
                        const files = await fs.readdir(path.join(SESSIONS_DIR, entry.name));
                        for (const file of files) {
                            if (file.endsWith(".json")) {
                                const content = await fs.readFile(path.join(SESSIONS_DIR, entry.name, file), "utf-8");
                                sessions.push(JSON.parse(content));
                            }
                        }
                    }
                }
            }
        }
        catch {
            // Directory doesn't exist or error reading
        }
        return sessions.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    }
}
//# sourceMappingURL=manager.js.map