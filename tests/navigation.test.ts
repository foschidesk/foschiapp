import { describe, it, expect } from "vitest";
import { NAV_REGISTRY, buildNav, groupNav } from "@/modules/navigation/registry";

describe("NAV_REGISTRY", () => {
  it("has unique keys", () => {
    const keys = Object.keys(NAV_REGISTRY);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("includes core MVP modules", () => {
    for (const k of ["dashboard", "customers", "products", "services", "orders", "bookings", "settings"]) {
      expect(NAV_REGISTRY[k]).toBeDefined();
    }
  });

  it("every item has required fields", () => {
    for (const item of Object.values(NAV_REGISTRY)) {
      expect(item.label).toBeTruthy();
      expect(item.href).toMatch(/^\/admin/);
      expect(item.group).toBeTruthy();
      // Lucide icon is a component (object/function depending on React version)
      expect(item.icon).toBeDefined();
    }
  });

  it("keys match item.key", () => {
    for (const [k, item] of Object.entries(NAV_REGISTRY)) {
      expect(item.key).toBe(k);
    }
  });
});

describe("buildNav", () => {
  it("filters by enabled keys", () => {
    const nav = buildNav(["dashboard", "customers"]);
    expect(nav.map((i) => i.key).sort()).toEqual(["customers", "dashboard"]);
  });

  it("returns only known keys", () => {
    const nav = buildNav(["dashboard"]);
    expect(nav).toHaveLength(1);
    expect(nav[0]?.key).toBe("dashboard");
  });

  it("ignores unknown keys", () => {
    const nav = buildNav(["nope", "dashboard"]);
    expect(nav).toHaveLength(1);
    expect(nav[0]?.key).toBe("dashboard");
  });

  it("returns empty for empty input (dashboard must be enabled explicitly)", () => {
    expect(buildNav([])).toEqual([]);
  });

  it("preserves input order for known keys", () => {
    const nav = buildNav(["orders", "dashboard", "customers"]);
    expect(nav.map((i) => i.key)).toEqual(["orders", "dashboard", "customers"]);
  });
});

describe("groupNav", () => {
  it("groups items by group field and keeps all items", () => {
    const nav = buildNav(Object.keys(NAV_REGISTRY));
    const groups = groupNav(nav);
    expect(groups.length).toBeGreaterThan(0);

    const flattened = groups.flatMap((g) => g.items);
    expect(flattened).toHaveLength(nav.length);
    expect(new Set(flattened.map((i) => i.key))).toEqual(new Set(nav.map((i) => i.key)));

    for (const g of groups) {
      expect(g.items.length).toBeGreaterThan(0);
      for (const item of g.items) {
        expect(item.group).toBe(g.group);
      }
    }
  });

  it("preserves relative order within each group", () => {
    const nav = buildNav(["customers", "crm", "products", "dashboard"]);
    const groups = groupNav(nav);
    for (const g of groups) {
      const original = nav.filter((i) => i.group === g.group).map((i) => i.key);
      expect(g.items.map((i) => i.key)).toEqual(original);
    }
  });
});
