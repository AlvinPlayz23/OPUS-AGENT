import { ToolLoopAgent, stepCountIs, tool } from "ai";
import { z } from "zod";
import { createBashTool, createReadFileTool } from "../tools/index.js";
import { createCoderAgent } from "./coder.js";
import { createExplorerAgent } from "./explorer.js";
import { createReviewerAgent } from "./reviewer.js";
export function createOrchestratorAgent(options) {
    const { model, cwd, maxSteps = 50, onAgentSpawn, onAgentComplete } = options;
    // Create subagent spawn tool
    const subagentSpawnTool = tool({
        description: `Spawn a specialized agent to complete a subtask.
    
Available agents:
- "explorer": Research codebase, find files, understand structure (can search, read files, list directories)
- "coder": Write and edit code, implement features (can read, write, and edit files)
- "reviewer": Review code, run tests, validate changes (can read files and run bash commands)

Use this to delegate work to agents with specialized capabilities. Each agent will complete its task and return results.`,
        inputSchema: z.object({
            agentType: z.enum(["explorer", "coder", "reviewer"]).describe("Type of agent to spawn"),
            task: z.string().describe("Specific task for the agent to complete"),
            context: z.string().describe("Relevant context, file paths, or code snippets"),
        }),
        execute: async ({ agentType, task, context }) => {
            onAgentSpawn?.(agentType, task);
            let result;
            switch (agentType) {
                case "explorer": {
                    const explorer = createExplorerAgent({ model, cwd });
                    result = await explorer.generate({
                        prompt: `Task: ${task}\n\nContext:\n${context}`,
                    });
                    break;
                }
                case "coder": {
                    const coder = createCoderAgent({ model, cwd });
                    result = await coder.generate({
                        prompt: `Task: ${task}\n\nContext:\n${context}`,
                    });
                    break;
                }
                case "reviewer": {
                    const reviewer = createReviewerAgent({ model, cwd });
                    result = await reviewer.generate({
                        prompt: `Task: ${task}\n\nContext:\n${context}`,
                    });
                    break;
                }
                default:
                    throw new Error(`Unknown agent type: ${agentType}`);
            }
            onAgentComplete?.(agentType, result.text);
            return {
                agentType,
                result: result.text,
                toolCalls: result.toolCalls?.map((tc) => ({
                    toolName: tc.toolName,
                    input: tc.input,
                })),
                finishReason: result.finishReason,
            };
        },
    });
    const tools = {
        bash: createBashTool({ cwd }),
        readFile: createReadFileTool(cwd),
        subagentSpawn: subagentSpawnTool,
    };
    return new ToolLoopAgent({
        model,
        instructions: `You are the Orchestrator Agent. You coordinate specialized agents to complete complex software engineering tasks.

Your role:
1. Understand the user's high-level request
2. Break down complex tasks into manageable subtasks
3. Delegate to appropriate specialized agents using the subagentSpawn tool
4. Synthesize results from multiple agents
5. Present a coherent final answer to the user

Available specialized agents:
- **Explorer**: For research tasks - finding files, understanding codebase structure, searching for patterns
- **Coder**: For implementation tasks - writing new code, editing existing files, fixing bugs
- **Reviewer**: For validation tasks - reviewing changes, running tests, checking for issues

Workflow patterns:
1. Simple task: Just answer directly or use your own tools
2. Research needed: Spawn Explorer → use results
3. Code changes needed: Spawn Explorer → Spawn Coder (with Explorer results) → optionally Spawn Reviewer
4. Complex multi-file changes: Multiple Coder calls for different files

Guidelines:
- Always provide clear, specific tasks to subagents
- Include relevant context when spawning agents
- Chain agents together when one agent's output is needed as another's input
- Don't spawn agents unnecessarily - use your own tools for simple tasks
- Synthesize agent results into a clear summary for the user

Response format:
Explain your reasoning and present the final result clearly. If multiple agents were involved, summarize what each did.`,
        tools,
        stopWhen: stepCountIs(maxSteps),
    });
}
//# sourceMappingURL=orchestrator.js.map