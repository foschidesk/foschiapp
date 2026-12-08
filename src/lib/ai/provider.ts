/**
 * AI provider abstraction — deliberately decoupled from any vendor.
 *
 * The business logic only depends on `AIProvider`. Concrete adapters
 * (OpenAI, Anthropic, Gemini, local…) are selected at runtime from
 * environment configuration. No adapter is imported unless configured,
 * so the platform never couples to a specific vendor.
 *
 * SECURITY INVARIANTS (enforced by callers, documented here):
 *  - Generation and action execution are SEPARATE stages.
 *  - Actions that mutate data (prices, payments, cancellations) require
 *    explicit human approval and are never executed from this layer.
 *  - Usage is metered per tenant against `ai_agents.monthly_limit`.
 *  - Logs are written to `ai_logs` for audit.
 */

export interface AIRequest {
  companyId: string;
  agentKey: string;
  prompt: string;
  /** Read-only context injected by the caller (tenant-scoped). */
  context?: Record<string, unknown>;
  /** Tool names the agent may *propose* (execution needs approval). */
  allowedTools?: string[];
}

export interface AIResponse {
  text: string;
  provider: string;
  model: string;
  promptTokens?: number;
  completionTokens?: number;
  /** Actions the model proposes — always require human approval. */
  proposedActions?: Array<{
    tool: string;
    payload: Record<string, unknown>;
  }>;
}

export interface AIProvider {
  readonly name: string;
  isConfigured(): boolean;
  generate(req: AIRequest): Promise<AIResponse>;
}

/** Registry of available providers (populated by adapters). */
const registry = new Map<string, AIProvider>();

export function registerProvider(provider: AIProvider): void {
  registry.set(provider.name, provider);
}

export function getProvider(name?: string): AIProvider | null {
  if (name && registry.has(name)) return registry.get(name)!;
  // Fallback: first configured provider
  for (const p of registry.values()) {
    if (p.isConfigured()) return p;
  }
  return null;
}

export function listProviders(): Array<{ name: string; configured: boolean }> {
  return [...registry.values()].map((p) => ({
    name: p.name,
    configured: p.isConfigured(),
  }));
}

/**
 * Placeholder provider used when nothing is configured.
 * It FAILS LOUDLY instead of faking responses — never simulate integrations.
 */
export class UnconfiguredProvider implements AIProvider {
  readonly name = "unconfigured";
  isConfigured() {
    return false;
  }
  async generate(req: AIRequest): Promise<AIResponse> {
    void req;
    throw new Error(
      "AI provider not configured. Set a provider API key in the server environment (see ENVIRONMENT.md)."
    );
  }
}

/**
 * Tools that are ALWAYS blocked for autonomous AI execution,
 * regardless of provider or tenant configuration.
 */
export const FORBIDDEN_AUTONOMOUS_TOOLS = new Set([
  "update_price",
  "confirm_payment",
  "delete_record",
  "cancel_order",
  "cancel_booking",
  "grant_permissions",
  "execute_sql",
]);

export function assertToolAllowed(tool: string): void {
  if (FORBIDDEN_AUTONOMOUS_TOOLS.has(tool)) {
    throw new Error(
      `Tool "${tool}" requires explicit human approval and cannot run autonomously.`
    );
  }
}
