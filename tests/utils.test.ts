import { describe, it, expect } from "vitest";
import { cn, slugify, formatMoney, safeJson } from "@/lib/utils";

describe("cn", () => {
  it("joins truthy class names", () => {
    expect(cn("a", "b")).toBe("a b");
  });
  it("skips falsy values", () => {
    expect(cn("a", false && "b", undefined, null, "c")).toBe("a c");
  });
  it("deduplicates via tailwind-merge", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });
});

describe("slugify", () => {
  it("lowercases and replaces spaces", () => {
    expect(slugify("Mi Negocio")).toBe("mi-negocio");
  });
  it("strips accents", () => {
    expect(slugify("Café & Tostado")).toBe("cafe-tostado");
  });
  it("collapses dashes", () => {
    expect(slugify("  ---hello---  ")).toBe("hello");
  });
  it("handles empty", () => {
    expect(slugify("")).toBe("");
  });
  it("truncates to 60 chars", () => {
    expect(slugify("a".repeat(100)).length).toBeLessThanOrEqual(60);
  });
});

describe("formatMoney", () => {
  it("formats ARS with es-AR currency symbol", () => {
    const out = formatMoney(1500, "ARS");
    // es-AR renders ARS as "$"
    expect(out).toContain("1.500");
    expect(out).toContain("$");
  });
  it("formats USD", () => {
    const out = formatMoney(100, "USD");
    expect(out).toContain("100");
    expect(out).toMatch(/US\$|\$|USD/);
  });
  it("handles zero", () => {
    expect(formatMoney(0, "ARS")).toContain("0");
  });
  it("falls back for invalid currency", () => {
    const out = formatMoney(10, "XXX");
    // either Intl accepts it or fallback string includes code
    expect(out.length).toBeGreaterThan(0);
  });
});

describe("safeJson", () => {
  it("parses valid JSON", () => {
    expect(safeJson('{"a":1}', {})).toEqual({ a: 1 });
  });
  it("returns fallback on invalid", () => {
    expect(safeJson("not-json", { fallback: true })).toEqual({ fallback: true });
  });
  it("returns fallback on null", () => {
    expect(safeJson(null, "fb")).toBe("fb");
  });
  it("passes through objects", () => {
    expect(safeJson({ x: 1 }, {})).toEqual({ x: 1 });
  });
});
