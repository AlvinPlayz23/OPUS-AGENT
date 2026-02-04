import { ToolLoopAgent } from "ai";
import type { LanguageModel } from "ai";
export interface CreateExplorerAgentOptions {
    model: LanguageModel;
    cwd: string;
    maxSteps?: number;
}
export declare function createExplorerAgent(options: CreateExplorerAgentOptions): ToolLoopAgent<never, {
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
    listDir: import("ai").Tool<{
        path: string;
        recursive?: boolean | undefined;
    }, {
        entries: string[];
        count: number;
        path: string;
    }>;
}, never>;
//# sourceMappingURL=explorer.d.ts.map