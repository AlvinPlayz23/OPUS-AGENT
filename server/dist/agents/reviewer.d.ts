import { ToolLoopAgent } from "ai";
import type { LanguageModel } from "ai";
export interface CreateReviewerAgentOptions {
    model: LanguageModel;
    cwd: string;
    maxSteps?: number;
}
export declare function createReviewerAgent(options: CreateReviewerAgentOptions): ToolLoopAgent<never, {
    readFile: import("ai").Tool<{
        path: string;
        limit?: number | undefined;
        offset?: number | undefined;
    }, {
        content: string;
        totalLines: number;
        returnedLines: number;
    }>;
    bash: import("ai").Tool<{
        command: string;
        description?: string | undefined;
    }, unknown>;
}, never>;
//# sourceMappingURL=reviewer.d.ts.map