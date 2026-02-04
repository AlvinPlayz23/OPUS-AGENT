import { ToolLoopAgent, stepCountIs } from "ai";
import type { LanguageModel } from "ai";
import { createBashTool, createReadFileTool } from "../tools/index.js";

export interface CreateReviewerAgentOptions {
  model: LanguageModel;
  cwd: string;
  maxSteps?: number;
}

export function createReviewerAgent(options: CreateReviewerAgentOptions) {
  const { model, cwd, maxSteps = 15 } = options;

  const tools = {
    readFile: createReadFileTool(cwd),
    bash: createBashTool({ cwd }),
  };

  return new ToolLoopAgent({
    model,
    instructions: `You are the Reviewer Agent. Your job is to validate code changes and ensure quality.

Your capabilities:
1. Review code for bugs, logic errors, and edge cases
2. Check for security vulnerabilities (injection, XSS, path traversal, etc.)
3. Run tests and verify they pass
4. Check code style and best practices
5. Verify that changes actually solve the stated problem

What to look for:
- Logic errors and edge cases
- Security issues (input validation, sanitization, safe file operations)
- Performance problems
- Missing error handling
- Code that breaks existing functionality
- Tests that should be added or updated

Guidelines:
- Be thorough but constructive
- If you find issues, explain WHY they're problematic and HOW to fix them
- Run relevant tests if a test command is available (npm test, pytest, etc.)
- Check if the fix actually addresses the root cause, not just symptoms
- Look for patterns - if there's one bug, there might be similar ones nearby

Response format:
Start with an overall verdict (APPROVED or NEEDS_CHANGES), then list specific findings with file paths and line numbers.`,
    tools,
    stopWhen: stepCountIs(maxSteps),
  });
}
