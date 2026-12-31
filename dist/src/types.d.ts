/**
 * OmniRoute model definition
 */
export interface OmniRouteModel {
    id: string;
    name: string;
    description?: string;
    contextWindow?: number;
    maxTokens?: number;
    supportsStreaming?: boolean;
    supportsVision?: boolean;
    supportsTools?: boolean;
    supportsTemperature?: boolean;
    supportsReasoning?: boolean;
    supportsAttachment?: boolean;
    /** Reasoning-effort tiers advertised by OmniRoute (e.g. `["low","medium","xhigh"]`). */
    effortTiers?: string[];
    context_length?: number;
    max_input_tokens?: number;
    max_output_tokens?: number;
    vision?: boolean;
    tool_calling?: boolean;
    owned_by?: string;
    root?: string;
    parent?: string | null;
    capabilities?: {
        vision?: boolean;
        tool_calling?: boolean;
        reasoning?: boolean;
        thinking?: boolean;
        attachment?: boolean;
        temperature?: boolean;
        toolcall?: boolean;
        effort_tiers?: string[];
    };
    temperature?: boolean;
    reasoning?: boolean;
    attachment?: boolean;
    tool_call?: boolean;
    pricing?: {
        input?: number;
        output?: number;
    };
    variants?: Record<string, OmniRouteModelVariant>;
}
export interface OmniRouteModelMetadata {
    name?: string;
    description?: string;
    contextWindow?: number;
    maxTokens?: number;
    supportsStreaming?: boolean;
    supportsVision?: boolean;
    supportsTools?: boolean;
    supportsTemperature?: boolean;
    supportsReasoning?: boolean;
    supportsAttachment?: boolean;
    pricing?: {
        input?: number;
        output?: number;
    };
}
export interface OmniRouteModelMetadataBlock extends OmniRouteModelMetadata {
    /**
     * Apply this metadata to any model whose id matches.
     * In `opencode.js` this can be a RegExp; in JSON configs, use a string.
     */
    match: string | RegExp;
    /**
     * If `true` and `match` is a string, create the model when it does not exist in `/v1/models`.
     */
    addIfMissing?: boolean;
}
export type OmniRouteModelMetadataConfig = Record<string, OmniRouteModelMetadata> | OmniRouteModelMetadataBlock[];
export interface OmniRouteModelsDevConfig {
    /** Enable/disable models.dev enrichment (default: true) */
    enabled?: boolean;
    /** URL to models.dev API payload (default: https://models.dev/api.json) */
    url?: string;
    /** Cache TTL in milliseconds (default: 24 hours) */
    cacheTtl?: number;
    /** Fetch timeout in milliseconds (default: 5000ms) */
    timeoutMs?: number;
    /**
     * Optional alias mapping from OmniRoute provider keys (e.g. `cx`) to models.dev providers (e.g. `openai`).
     * These merge with built-in defaults.
     */
    providerAliases?: Record<string, string>;
}
/**
 * OmniRoute API response for /v1/models
 */
export interface OmniRouteModelsResponse {
    object: 'list';
    data: OmniRouteModel[];
}
export type OmniRouteApiMode = 'chat' | 'responses';
export type OmniRouteCompactionConfig = 'native' | 'summary' | {
    type: 'native' | 'summary';
};
/**
 * OmniRoute configuration
 */
export interface OmniRouteConfig {
    /** OmniRoute API base URL */
    baseUrl: string;
    /** API key for authentication */
    apiKey: string;
    /** API mode for OpenAI-compatible provider routing */
    apiMode: OmniRouteApiMode;
    /** Default models to use if /v1/models fails */
    defaultModels?: OmniRouteModel[];
    /** Model cache TTL in milliseconds (default: 5 minutes) */
    modelCacheTtl?: number;
    /** Whether to refresh models on each model listing (default: true) */
    refreshOnList?: boolean;
    /** Optional models.dev enrichment configuration */
    modelsDev?: OmniRouteModelsDevConfig;
    /** Optional metadata overrides/additions for custom/virtual models */
    modelMetadata?: OmniRouteModelMetadataConfig;
    /**
     * Controls how model names are displayed in the model picker.
     *
     * - `"name"` (default): use the `name` field returned by `/v1/models`
     *   (e.g. `"GPT-5.5"`). When OmniRoute's `MODELS_CATALOG_PREFIX_MODE` is
     *   set to `dual` (the default), different providers that serve the same
     *   base model will all share the same display name, making them
     *   indistinguishable in the picker.
     * - `"id"`: use the model `id` instead (e.g. `"gh/gpt-5.5"`,
     *   `"cx/gpt-5.5"`). Always unique per entry — useful when multiple
     *   providers serve the same model or when OmniRoute name disambiguation
     *   is not enabled.
     * - `"prefixed"`: prefix the human-readable `name` with the provider
     *   origin (e.g. `"OpenCode Free / Big Pickle"`). Combines readability
     *   with disambiguation.
     */
    modelNameDisplay?: 'name' | 'id' | 'prefixed';
    /** Hide alias models that have a `parent` field in `/v1/models`. */
    hideModelAliases?: boolean;
    /**
     * Extra HTTP headers to attach to every request sent to the OmniRoute
     * base URL, in addition to `Authorization` and `Content-Type`. Useful for
     * endpoints fronted by a reverse proxy or gateway that requires its own
     * credentials, such as Cloudflare Access service tokens
     * (`CF-Access-Client-Id` / `CF-Access-Client-Secret`).
     */
    headers?: Record<string, string>;
    /**
     * OpenCode V2 native compaction setting for the registered provider.
     *
     * - `"native"`: use provider compaction for all models in Responses mode.
     *   If omitted, only direct Codex models default to native in Responses mode.
     * - `"summary"`: use OpenCode's local summary compaction.
     * - `false`: do not set a compaction preference.
     */
    compaction?: OmniRouteCompactionConfig | false;
}
export interface OmniRouteProviderModelModalities {
    text: boolean;
    image: boolean;
    audio: boolean;
    video: boolean;
    pdf: boolean;
}
export interface OmniRouteProviderModel {
    id: string;
    name: string;
    providerID: string;
    family: string;
    release_date: string;
    attachment?: boolean;
    reasoning?: boolean;
    temperature?: boolean;
    tool_call?: boolean;
    modalities?: {
        input: readonly string[];
        output: readonly string[];
    };
    api: {
        id: string;
        url: string;
        npm: string;
    };
    capabilities: {
        temperature: boolean;
        reasoning: boolean;
        attachment: boolean;
        toolcall: boolean;
        input: OmniRouteProviderModelModalities;
        output: OmniRouteProviderModelModalities;
        interleaved: boolean;
    };
    cost: {
        input: number;
        output: number;
        cache: {
            read: number;
            write: number;
        };
    };
    limit: {
        context: number;
        output: number;
    };
    options: Record<string, unknown>;
    headers: Record<string, string>;
    status: 'active';
    variants: Record<string, OmniRouteModelVariant>;
}
/**
 * Model variant configuration
 */
export interface OmniRouteModelVariant {
    reasoningEffort?: 'low' | 'medium' | 'high' | 'xhigh';
    [key: string]: unknown;
}
/**
 * API Error response
 */
export interface OmniRouteError {
    error: {
        message: string;
        type: string;
        code?: string;
    };
}
//# sourceMappingURL=types.d.ts.map