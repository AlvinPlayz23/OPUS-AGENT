import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

export type ProviderType = "openai" | "openai-compatible";

export interface LLMConfig {
  provider: ProviderType;
  model: string;
  apiKey?: string;
  baseUrl?: string;
}

export function createLLM(config: LLMConfig): LanguageModel {
  const apiKey = config.apiKey || process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "No API key provided. Set OPENAI_API_KEY environment variable or provide apiKey in config.",
    );
  }

  // Determine base URL - check env var first, then config
  let baseURL: string;
  if (process.env.OPUS_BASE_URL) {
    baseURL = process.env.OPUS_BASE_URL;
  } else if (config.baseUrl) {
    baseURL = config.baseUrl;
  } else if (config.provider === "openai") {
    baseURL = "https://api.openai.com/v1";
  } else {
    throw new Error("baseUrl is required for openai-compatible providers. Set OPUS_BASE_URL or add to config.");
  }

  const provider = createOpenAICompatible({
    name: config.provider === "openai" ? "openai" : "custom",
    apiKey,
    baseURL,
    includeUsage: true,
  });

  return provider(config.model);
}

export const DEFAULT_MODELS: Record<ProviderType, string> = {
  openai: "gpt-4",
  "openai-compatible": "llama-3.1-70b",
};

// Preset configurations for popular OpenAI-compatible providers
export const OPENAI_COMPATIBLE_PROVIDERS: Record<
  string,
  { name: string; baseUrl: string; defaultModel: string }
> = {
  groq: {
    name: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.1-70b-versatile",
  },
  together: {
    name: "Together AI",
    baseUrl: "https://api.together.xyz/v1",
    defaultModel: "meta-llama/Llama-3.1-70B-Instruct-Turbo",
  },
  fireworks: {
    name: "Fireworks AI",
    baseUrl: "https://api.fireworks.ai/inference/v1",
    defaultModel: "accounts/fireworks/models/llama-v3p1-70b-instruct",
  },
  custom: {
    name: "Custom",
    baseUrl: "",
    defaultModel: "",
  },
};
