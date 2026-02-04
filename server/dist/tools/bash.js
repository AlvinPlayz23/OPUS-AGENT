import { spawn } from "node:child_process";
import { tool } from "ai";
import { z } from "zod";
export function createBashTool(options) {
    const { cwd, timeout = 120000, maxOutputLength = 30000 } = options;
    return tool({
        description: `Execute bash commands in the working directory.
    
Working Directory: ${cwd}

Common operations:
  ls -la              # List files with details
  find . -name '*.ts' # Find files by pattern
  grep -r 'pattern' . # Search file contents
  cat <file>          # View file contents
  npm install         # Install dependencies
  npm test            # Run tests

Note: Commands run from the working directory. Use relative paths.`,
        inputSchema: z.object({
            command: z.string().describe("The bash command to execute"),
            description: z
                .string()
                .optional()
                .describe("Description of what this command does (for logging)"),
        }),
        execute: async ({ command, description }) => {
            return new Promise((resolve, reject) => {
                const child = spawn("bash", ["-c", command], {
                    cwd,
                    env: { ...process.env, FORCE_COLOR: "1" },
                });
                let stdout = "";
                let stderr = "";
                const timeoutId = setTimeout(() => {
                    child.kill("SIGTERM");
                    reject(new Error(`Command timed out after ${timeout}ms`));
                }, timeout);
                child.stdout?.on("data", (data) => {
                    stdout += data.toString();
                });
                child.stderr?.on("data", (data) => {
                    stderr += data.toString();
                });
                child.on("close", (code) => {
                    clearTimeout(timeoutId);
                    // Truncate output if too long
                    const truncate = (str) => {
                        if (str.length <= maxOutputLength)
                            return str;
                        return (str.slice(0, maxOutputLength) +
                            `\n\n[Output truncated: ${str.length - maxOutputLength} characters removed]`);
                    };
                    resolve({
                        stdout: truncate(stdout),
                        stderr: truncate(stderr),
                        exitCode: code ?? 0,
                        command,
                        description,
                    });
                });
                child.on("error", reject);
            });
        },
    });
}
//# sourceMappingURL=bash.js.map