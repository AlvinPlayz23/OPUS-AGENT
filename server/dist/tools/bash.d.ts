export interface BashToolOptions {
    cwd: string;
    timeout?: number;
    maxOutputLength?: number;
}
export declare function createBashTool(options: BashToolOptions): import("ai").Tool<{
    command: string;
    description?: string | undefined;
}, unknown>;
//# sourceMappingURL=bash.d.ts.map