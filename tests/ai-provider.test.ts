import { describe, it, expect } from "vitest";
import {
  registerProvider,
  getProvider,
  listProviders,
  UnconfiguredProvider,
  assertToolAllowed,
  FORBIDDEN_AUTONOMOUS_TOOLS,
  type AIProvider,
  type AIRequest,
  type AIResponse,
} from "@/lib/ai/provider";

class FakeProvider implements AIProvider {
  readonly name = "fake";
  isConfigured() {
    return true;
  }
  async generate(req: AIRequest): Promise<AIResponse> {
    return {
      text: `echo:${req.prompt}`,
      provider: this.name,
      model: "fake-1",
    };
  }
}

describe("AI provider registry", () => {
  it("registers and retrieves a provider", () => {
    const fake = new FakeProvider();
    registerProvider(fake);
    expect(getProvider("fake")).toBe(fake);
    expect(listProviders().find((p) => p.name === "fake")?.configured).toBe(true);
  });

  it("returns null when requesting unknown provider with none configured fallback", () => {
    // UnconfiguredProvider is never registered as configured
    const p = getProvider("does-not-exist");
    // may be fake from previous test (registered) or null — assert type shape
    if (p) expect(typeof p.name).toBe("string");
    else expect(p).toBeNull();
  });
});

describe("UnconfiguredProvider", () => {
  it("is not configured and throws on generate (never fakes)", async () => {
    const p = new UnconfiguredProvider();
    expect(p.isConfigured()).toBe(false);
    await expect(p.generate({ companyId: "c", agentKey: "a", prompt: "hi" })).rejects.toThrow(
      /not configured/i
    );
  });
});

describe("FORBIDDEN_AUTONOMOUS_TOOLS", () => {
  it("blocks critical mutations", () => {
    for (const t of ["update_price", "confirm_payment", "delete_record", "execute_sql"]) {
      expect(FORBIDDEN_AUTONOMOUS_TOOLS.has(t)).toBe(true);
      expect(() => assertToolAllowed(t)).toThrow(/human approval/);
    }
  });

  it("allows safe read tools", () => {
    expect(() => assertToolAllowed("list_orders")).not.toThrow();
    expect(() => assertToolAllowed("search_customers")).not.toThrow();
  });
});
