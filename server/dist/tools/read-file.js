import fs from "node:fs/promises";
import path from "node:path";
import { tool } from "ai";
import { z } from "zod";
export function createReadFileTool(cwd) {
    return tool({
        description: "Read the contents of a file. Returns content with line numbers.",
        inputSchema: z.object({
            path: z.string().describe("The path to the file to read (relative or absolute)"),
            limit: z.number().optional().describe("Max lines to read (default: 2000)"),
            offset: z.number().optional().describe("Line number to start from (0-based)"),
        }),
        execute: async ({ path: filePath, limit = 2000, offset = 0 }) => {
            const resolvedPath = path.resolve(cwd, filePath);
            // Security: Ensure path is within working directory
            if (!resolvedPath.startsWith(path.resolve(cwd))) {
                throw new Error("Access denied: Path outside working directory");
            }
            const content = await fs.readFile(resolvedPath, "utf-8");
            const lines = content.split("\n");
            const slicedLines = lines.slice(offset, offset + limit);
            // Add line numbers
            const numberedContent = slicedLines
                .map((line, idx) => `${offset + idx + 1}| ${line}`)
                .join("\n");
            return {
                content: numberedContent,
                totalLines: lines.length,
                returnedLines: slicedLines.length,
            };
        },
    });
}
//# sourceMappingURL=read-file.js.map