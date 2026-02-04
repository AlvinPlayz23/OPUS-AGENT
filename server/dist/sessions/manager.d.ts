import type { Agent, Message, Session } from "../types/index.js";
export declare class SessionManager {
    private sessions;
    createSession(cwd: string): Promise<Session>;
    getSession(id: string): Promise<Session | undefined>;
    addMessage(sessionId: string, message: Message): Promise<void>;
    updateAgents(sessionId: string, agents: Agent[]): Promise<void>;
    updateStatus(sessionId: string, status: string): Promise<void>;
    updateTokens(sessionId: string, tokens: number): Promise<void>;
    private saveSession;
    private loadSession;
    listSessions(dateStr?: string): Promise<Session[]>;
}
//# sourceMappingURL=manager.d.ts.map