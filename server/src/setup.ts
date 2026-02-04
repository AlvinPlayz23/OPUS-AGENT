import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import readline from "node:readline";

const CONFIG_DIR = path.join(os.homedir(), ".opus");
const CONFIG_FILE = path.join(CONFIG_DIR, "config.json");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: true,
});

function ask(question: string): Promise<string> {
  return new Promise((resolve) => {
    // Force output to ensure prompt is shown
    process.stdout.write(question);
    process.stdout.write(" ");
    
    rl.question("", (answer) => {
      resolve(answer.trim());
    });
  });
}

async function setupWizard() {
  console.log("\n🤖 OPUS Server - Setup Wizard\n");
  console.log("This wizard will help you configure OPUS.\n");

  // Check for existing config
  let existingConfig: Record<string, unknown> = {};
  try {
    const content = await fs.readFile(CONFIG_FILE, "utf-8");
    existingConfig = JSON.parse(content);
    console.log("⚠️  Existing configuration found. You can update it now.\n");
  } catch {
    console.log("ℹ️  No existing configuration found. Let's create one!\n");
  }

  console.log("─────────────────────────────────────\n");

  // Provider selection
  console.log("Step 1: Select your AI Provider");
  console.log("  1. OpenAI (official) - Recommended");
  console.log("  2. OpenAI-Compatible Provider (Groq, Together, etc.)");
  
  const providerChoice = await ask("\nEnter choice (1-2):");
  console.log("");
  const provider = providerChoice === "2" ? "openai-compatible" : "openai";

  // API Key
  console.log("Step 2: API Key");
  if (provider === "openai") {
    console.log("  Get your key from: https://platform.openai.com/api-keys");
  } else {
    console.log("  Enter your OpenAI-compatible provider API key");
  }
  
  const apiKey = await ask("\nAPI Key:");
  console.log("");
  
  if (!apiKey) {
    console.log("❌ API key is required. Exiting.");
    rl.close();
    process.exit(1);
  }

  // Model selection
  let model = "gpt-4";
  let baseUrl = "";
  
  if (provider === "openai") {
    console.log("Step 3: Select Model");
    console.log("  1. gpt-4 (Recommended)");
    console.log("  2. gpt-4-turbo");
    console.log("  3. gpt-3.5-turbo");
    console.log("  4. gpt-4o");
    console.log("  5. Custom");
    
    const modelChoice = await ask("\nEnter choice (1-5):");
    console.log("");
    if (modelChoice === "2") model = "gpt-4-turbo";
    else if (modelChoice === "3") model = "gpt-3.5-turbo";
    else if (modelChoice === "4") model = "gpt-4o";
    else if (modelChoice === "5") {
      model = await ask("Enter custom model:") || "gpt-4";
      console.log("");
    }
  } else {
    console.log("Step 3: Custom Provider Settings");
    baseUrl = await ask("Base URL (e.g., https://api.groq.com/openai/v1):") || "";
    console.log("");
    model = await ask("Model ID:") || "llama-3.1-70b";
    console.log("");
  }

  // Safety settings
  console.log("Step 4: Safety Settings");
  console.log("  When to require approval for bash commands:");
  console.log("  1. dangerous - Destructive commands only (default)");
  console.log("  2. always - Always ask");
  console.log("  3. never - Never ask");
  
  const safetyChoice = await ask("\nEnter choice (1-3):");
  console.log("");
  const bashApproval = safetyChoice === "2" ? "always" : safetyChoice === "3" ? "never" : "dangerous";

  console.log("─────────────────────────────────────\n");

  // Create config
  const config: Record<string, unknown> = {
    provider,
    model,
    apiKey,
    bashApproval,
    maxToolCalls: 50,
  };
  
  if (baseUrl) {
    config.baseUrl = baseUrl;
  }

  // Save config
  try {
    await fs.mkdir(CONFIG_DIR, { recursive: true });
    await fs.writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), "utf-8");
    
    console.log("✅ Configuration saved successfully!");
    console.log(`📁 Location: ${CONFIG_FILE}\n`);
    console.log("🚀 You can now start the server:");
    console.log("   bun run dev\n");
    
  } catch (error) {
    console.error("\n❌ Failed to save configuration:", error);
    rl.close();
    process.exit(1);
  }

  rl.close();
}

// Export for programmatic use
export { setupWizard };

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  setupWizard().catch((error) => {
    console.error("Setup failed:", error);
    rl.close();
    process.exit(1);
  });
}
