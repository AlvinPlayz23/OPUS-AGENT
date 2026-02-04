import type { LanguageModel } from "ai";
export type ProviderType = "openai" | "openai-compatible";
export interface LLMConfig {
    provider: ProviderType;
    model: string;
    apiKey?: string;
    baseUrl?: string;
}
export declare function createLLM(config: LLMConfig): LanguageModel;
export declare const DEFAULT_MODELS: Record<ProviderType, string>;
export declare const OPENAI_COMPATIBLE_PROVIDERS: Record<string, {
    name: string;
    baseUrl: string;
    defaultModel: string;
}>;
//# sourceMappingURL=llm.d.ts.map