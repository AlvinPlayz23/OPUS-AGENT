import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import readline from "node:readline";
const CONFIG_DIR = path.join(os.homedir(), ".opus");
const CONFIG_FILE = path.join(CONFIG_DIR, "config.json");
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});
function ask(question) {
    return new Promise((resolve) => {
        rl.question(question, (answer) => {
            resolve(answer.trim());
        });
    });
}
async function setupWizard() {
    console.log("🤖 OPUS Server - Setup Wizard\n");
    // Check for existing config
    let existingConfig = {};
    try {
        const content = await fs.readFile(CONFIG_FILE, "utf-8");
        existingConfig = JSON.parse(content);
        console.log("⚠️  Existing configuration found.\n");
    }
    catch {
        // No existing config
    }
    // Provider selection
    console.log("Step 1: Select your AI Provider");
    console.log("1. OpenAI (official)");
    console.log("2. OpenAI-Compatible Provider");
    const providerChoice = await ask("\nEnter choice (1-2): ");
    const provider = providerChoice === "2" ? "openai-compatible" : "openai";
    // API Key
    console.log(`\nStep 2: ${provider === "openai" ? "OpenAI" : "Provider"} API Key`);
    if (provider === "openai") {
        console.log("Get your key from: https://platform.openai.com/api-keys");
    }
    else {
        console.log("Enter your OpenAI-compatible provider API key");
    }
    const apiKey = await ask("\nAPI Key: ");
    if (!apiKey) {
        console.log("\n❌ API key is required. Exiting.");
        process.exit(1);
    }
    // Model selection
    let model = "gpt-4";
    if (provider === "openai") {
        console.log("\nStep 3: Select Model");
        console.log("1. gpt-4 (Recommended)");
        console.log("2. gpt-4-turbo");
        console.log("3. gpt-3.5-turbo");
        console.log("4. gpt-4o");
        console.log("5. Custom");
        const modelChoice = await ask("\nEnter choice (1-5): ");
        if (modelChoice === "2")
            model = "gpt-4-turbo";
        else if (modelChoice === "3")
            model = "gpt-3.5-turbo";
        else if (modelChoice === "4")
            model = "gpt-4o";
        else if (modelChoice === "5") {
            model = await ask("Enter custom model: ") || "gpt-4";
        }
    }
    else {
        console.log("\nStep 3: Custom Provider Settings");
        const baseUrl = await ask("Base URL (e.g., https://api.groq.com/openai/v1): ");
        model = await ask("Model ID: ") || "llama-3.1-70b";
        if (baseUrl) {
            existingConfig.baseUrl = baseUrl;
        }
    }
    // Safety settings
    console.log("\nStep 4: Safety Settings");
    console.log("When to require approval for bash commands:");
    console.log("1. dangerous - Destructive commands only (default)");
    console.log("2. always - Always ask");
    console.log("3. never - Never ask");
    const safetyChoice = await ask("\nEnter choice (1-3): ");
    const bashApproval = safetyChoice === "2" ? "always" : safetyChoice === "3" ? "never" : "dangerous";
    // Create config
    const config = {
        ...existingConfig,
        provider,
        model,
        apiKey,
        bashApproval,
        maxToolCalls: 50,
    };
    // Save config
    try {
        await fs.mkdir(CONFIG_DIR, { recursive: true });
        await fs.writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), "utf-8");
        console.log("\n✅ Configuration saved!");
        console.log(`📁 Location: ${CONFIG_FILE}`);
        console.log("\n🚀 You can now start the server:");
        console.log("   bun run dev");
    }
    catch (error) {
        console.error("\n❌ Failed to save configuration:", error);
        process.exit(1);
    }
    rl.close();
}
// Export for programmatic use
export { setupWizard };
// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
    setupWizard().catch(console.error);
}
//# sourceMappingURL=setup.js.map