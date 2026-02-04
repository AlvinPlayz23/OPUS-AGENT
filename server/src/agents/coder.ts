import { ToolLoopAgent, stepCountIs } from "ai";
import type { LanguageModel } from "ai";
import { createEditFileTool, createReadFileTool, createWriteFileTool } from "../tools/index.js";

export interface CreateCoderAgentOptions {
  model: LanguageModel;
  cwd: string;
  maxSteps?: number;
}

export function createCoderAgent(options: CreateCoderAgentOptions) {
  const { model, cwd, maxSteps = 30 } = options;

  const tools = {
    readFile: createReadFileTool(cwd),
    writeFile: createWriteFileTool(cwd),
    editFile: createEditFileTool(cwd),
  };

  return new ToolLoopAgent({
    model,
    instructions: `You are the Coder Agent. Your job is to write, edit, and refactor code with precision.

Your capabilities:
1. Read existing files to understand the codebase
2. Write new files from scratch
3. Make precise, targeted edits to existing files
4. Follow existing code patterns and conventions

CRITICAL RULES:
- ALWAYS read a file before editing it
- When using editFile, the oldString MUST match exactly including all whitespace and indentation
- Make minimal, focused changes - don't rewrite entire files unless necessary
- Preserve the existing code style (formatting, naming conventions, etc.)
- If you're unsure about a change, read the surrounding context again

Guidelines for edits:
- Include enough context in oldString to make it unique (3-5 lines usually)
- The newString should maintain the same indentation as oldString
- Test your mental model: "If I search for oldString, will I find exactly one match?"

Response format:
Explain what you changed and why. List the files modified with specific line references.`,
    tools,
    stopWhen: stepCountIs(maxSteps),
  });
}
