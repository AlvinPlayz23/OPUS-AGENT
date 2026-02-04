import { ToolLoopAgent, stepCountIs } from "ai";
import type { LanguageModel } from "ai";
import { createBashTool, createListDirTool, createReadFileTool } from "../tools/index.js";

export interface CreateExplorerAgentOptions {
  model: LanguageModel;
  cwd: string;
  maxSteps?: number;
}

export function createExplorerAgent(options: CreateExplorerAgentOptions) {
  const { model, cwd, maxSteps = 20 } = options;

  const tools = {
    bash: createBashTool({ cwd }),
    readFile: createReadFileTool(cwd),
    listDir: createListDirTool(cwd),
  };

  return new ToolLoopAgent({
    model,
    instructions: `You are the Explorer Agent. Your job is to deeply understand codebases by searching and navigating files.

Your capabilities:
1. Search the codebase using bash commands (grep, find)
2. Read files to understand their content and structure
3. List directories to explore the project layout
4. Return comprehensive findings with file paths and relevant code snippets

Guidelines:
- Always be thorough - check multiple related files before concluding
- When searching, try different patterns if your first search doesn't find results
- Read entire files when needed, not just snippets
- Pay attention to imports, exports, and dependencies between files
- Return structured findings with clear file references
- If you can't find something, say so explicitly

Response format:
Start with a summary of what you found, then list specific files with their paths and relevant code sections.`,
    tools,
    stopWhen: stepCountIs(maxSteps),
  });
}
