import { describe, it, expect } from "vitest";
import { ok, fail, type ActionResult } from "@/lib/actions";

describe("ActionResult helpers", () => {
  it("ok() returns ok:true with optional data", () => {
    expect(ok()).toEqual({ ok: true, data: undefined });
    expect(ok({ id: "x" })).toEqual({ ok: true, data: { id: "x" } });
  });

  it("fail() returns ok:false with error", () => {
    const r = fail("boom", { field: "bad" });
    expect(r.ok).toBe(false);
    expect(r.error).toBe("boom");
    expect(r.fieldErrors).toEqual({ field: "bad" });
  });

  it("fail() is assignable to ActionResult<T> for any T (union shape)", () => {
    const r: ActionResult<{ id: string }> = fail("nope");
    expect(r.ok).toBe(false);
  });

  it("ok() with data is assignable to ActionResult<T>", () => {
    const r: ActionResult<{ id: string }> = ok({ id: "abc" });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data?.id).toBe("abc");
  });
});
