import { ToolLoopAgent } from "ai";
import type { LanguageModel } from "ai";
export interface CreateCoderAgentOptions {
    model: LanguageModel;
    cwd: string;
    maxSteps?: number;
}
export declare function createCoderAgent(options: CreateCoderAgentOptions): ToolLoopAgent<never, {
    readFile: import("ai").Tool<{
        path: string;
        limit?: number | undefined;
        offset?: number | undefined;
    }, {
        content: string;
        totalLines: number;
        returnedLines: number;
    }>;
    writeFile: import("ai").Tool<{
        path: string;
        content: string;
    }, {
        success: boolean;
        path: string;
        bytesWritten: number;
    }>;
    editFile: import("ai").Tool<{
        path: string;
        oldString: string;
        newString: string;
    }, {
        success: boolean;
        path: string;
        bytesChanged: number;
    }>;
}, never>;
//# sourceMappingURL=coder.d.ts.map