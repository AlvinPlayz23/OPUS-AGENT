export interface Message {
    id: string;
    role: "user" | "assistant" | "system" | "agent";
    content: string;
    timestamp: string;
    agentType?: string;
}
export interface Agent {
    type: string;
    status: "running" | "completed" | "error";
    task?: string;
}
export interface Session {
    id: string;
    createdAt: string;
    updatedAt: string;
    messages: Message[];
    activeAgents: Agent[];
    status: string;
    tokens?: number;
    cwd: string;
}
export interface SSEEvent {
    type: "message" | "agent" | "status" | "token" | "tool" | "error" | "complete";
    data: unknown;
    timestamp: string;
}
export interface ChatRequest {
    message: string;
    sessionId?: string;
}
export interface ChatResponse {
    sessionId: string;
    message?: Message;
    error?: string;
}
export interface ServerConfig {
    port: number;
    apiKey: string;
    provider: "openai" | "openai-compatible";
    model: string;
    baseUrl?: string;
    maxToolCalls: number;
}
//# sourceMappingURL=index.d.ts.map