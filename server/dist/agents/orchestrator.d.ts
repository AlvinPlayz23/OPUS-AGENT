import { ToolLoopAgent } from "ai";
import type { LanguageModel } from "ai";
export interface CreateOrchestratorAgentOptions {
    model: LanguageModel;
    cwd: string;
    maxSteps?: number;
    onAgentSpawn?: (agentType: string, task: string) => void;
    onAgentComplete?: (agentType: string, result: string) => void;
}
export declare function createOrchestratorAgent(options: CreateOrchestratorAgentOptions): ToolLoopAgent<never, {
    bash: import("ai").Tool<{
        command: string;
        description?: string | undefined;
    }, unknown>;
    readFile: import("ai").Tool<{
        path: string;
        limit?: number | undefined;
        offset?: number | undefined;
    }, {
        content: string;
        totalLines: number;
        returnedLines: number;
    }>;
    subagentSpawn: import("ai").Tool<{
        agentType: "explorer" | "coder" | "reviewer";
        task: string;
        context: string;
    }, {
        agentType: "explorer" | "coder" | "reviewer";
        result: string;
        toolCalls: {
            toolName: string;
            input: unknown;
        }[];
        finishReason: import("ai").FinishReason;
    }>;
}, never>;
//# sourceMappingURL=orchestrator.d.ts.map