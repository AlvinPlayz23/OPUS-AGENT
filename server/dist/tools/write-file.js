import fs from "node:fs/promises";
import path from "node:path";
import { tool } from "ai";
import { z } from "zod";
export function createWriteFileTool(cwd) {
    return tool({
        description: `Write content to a file. Creates parent directories if needed. Will overwrite existing files.`,
        inputSchema: z.object({
            path: z.string().describe("The path where the file should be written"),
            content: z.string().describe("The content to write to the file"),
        }),
        execute: async ({ path: filePath, content }) => {
            const resolvedPath = path.resolve(cwd, filePath);
            // Security: Ensure path is within working directory
            if (!resolvedPath.startsWith(path.resolve(cwd))) {
                throw new Error("Access denied: Path outside working directory");
            }
            // Create parent directories
            await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
            // Write file
            await fs.writeFile(resolvedPath, content, "utf-8");
            return {
                success: true,
                path: filePath,
                bytesWritten: content.length,
            };
        },
    });
}
//# sourceMappingURL=write-file.js.map