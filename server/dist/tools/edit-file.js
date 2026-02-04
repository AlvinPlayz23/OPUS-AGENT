import fs from "node:fs/promises";
import path from "node:path";
import { tool } from "ai";
import { z } from "zod";
export function createEditFileTool(cwd) {
    return tool({
        description: `Edit a file by replacing specific text. Use this for targeted changes.
    
CRITICAL: The oldString must match EXACTLY including whitespace, indentation, and newlines.
When editing, preserve the exact indentation - the newString should have the same indentation as the oldString.

Example:
  oldString: "  function foo() {\\n    return 1;\\n  }"
  newString: "  function foo() {\\n    return 2;\\n  }"`,
        inputSchema: z.object({
            path: z.string().describe("The path to the file to edit"),
            oldString: z.string().describe("The exact text to replace (including indentation)"),
            newString: z.string().describe("The replacement text"),
        }),
        execute: async ({ path: filePath, oldString, newString }) => {
            const resolvedPath = path.resolve(cwd, filePath);
            // Security check
            if (!resolvedPath.startsWith(path.resolve(cwd))) {
                throw new Error("Access denied: Path outside working directory");
            }
            // Read current content
            const content = await fs.readFile(resolvedPath, "utf-8");
            // Check if oldString exists
            if (!content.includes(oldString)) {
                throw new Error(`oldString not found in file. Make sure to include exact whitespace and indentation.\n` +
                    `Looking for:\n${oldString.slice(0, 100)}...`);
            }
            // Count occurrences
            const occurrences = content.split(oldString).length - 1;
            if (occurrences > 1) {
                throw new Error(`oldString found ${occurrences} times in file. Please provide more context to make it unique.`);
            }
            // Perform replacement
            const newContent = content.replace(oldString, newString);
            // Write back
            await fs.writeFile(resolvedPath, newContent, "utf-8");
            return {
                success: true,
                path: filePath,
                bytesChanged: newString.length - oldString.length,
            };
        },
    });
}
//# sourceMappingURL=edit-file.js.map