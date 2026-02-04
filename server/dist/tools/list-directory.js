import fs from "node:fs/promises";
import path from "node:path";
import { tool } from "ai";
import { z } from "zod";
function formatBytes(bytes) {
    if (bytes === 0)
        return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${Number.parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
export function createListDirTool(cwd) {
    return tool({
        description: "List files and directories at a given path.",
        inputSchema: z.object({
            path: z.string().describe("Directory path (relative or absolute)"),
            recursive: z.boolean().optional().describe("List recursively (default: false)"),
        }),
        execute: async ({ path: dirPath, recursive = false }) => {
            const resolvedPath = path.resolve(cwd, dirPath);
            // Security check
            if (!resolvedPath.startsWith(path.resolve(cwd))) {
                throw new Error("Access denied: Path outside working directory");
            }
            async function listDirRecursive(currentPath, depth = 0) {
                const entries = await fs.readdir(currentPath, { withFileTypes: true });
                const results = [];
                for (const entry of entries) {
                    const fullPath = path.join(currentPath, entry.name);
                    const indent = "  ".repeat(depth);
                    if (entry.isDirectory()) {
                        results.push(`${indent}📁 ${entry.name}/`);
                        if (recursive && depth < 3) {
                            try {
                                const subEntries = await listDirRecursive(fullPath, depth + 1);
                                results.push(...subEntries);
                            }
                            catch {
                                // Skip directories we can't read
                            }
                        }
                    }
                    else {
                        const stats = await fs.stat(fullPath);
                        const size = formatBytes(stats.size);
                        results.push(`${indent}📄 ${entry.name} (${size})`);
                    }
                }
                return results;
            }
            const entries = await listDirRecursive(resolvedPath);
            return {
                entries,
                count: entries.length,
                path: dirPath,
            };
        },
    });
}
//# sourceMappingURL=list-directory.js.map