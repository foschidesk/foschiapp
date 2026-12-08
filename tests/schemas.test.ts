import { describe, it, expect } from "vitest";
import {
  loginSchema,
  registerSchema,
  createCompanySchema,
  customerSchema,
  productSchema,
  serviceSchema,
  createOrderSchema,
  bookingSchema,
  inviteMemberSchema,
} from "@/lib/validations/schemas";

describe("loginSchema", () => {
  it("accepts valid email + password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "secret12" }).success).toBe(true);
  });
  it("rejects bad email", () => {
    expect(loginSchema.safeParse({ email: "nope", password: "secret12" }).success).toBe(false);
  });
});

describe("registerSchema", () => {
  const base = {
    fullName: "Ana García",
    email: "a@b.co",
    password: "secret12",
    confirmPassword: "secret12",
  };
  it("accepts matching passwords", () => {
    expect(registerSchema.safeParse(base).success).toBe(true);
  });
  it("rejects mismatched passwords", () => {
    expect(
      registerSchema.safeParse({ ...base, confirmPassword: "OTHER123" }).success
    ).toBe(false);
  });
  it("requires fullName min length", () => {
    expect(registerSchema.safeParse({ ...base, fullName: "A" }).success).toBe(false);
  });
});

describe("createCompanySchema", () => {
  const base = {
    name: "Café Local",
    slug: "cafe-local",
    template: "retail",
    currency: "ARS",
    timezone: "America/Argentina/Buenos_Aires",
  };
  it("accepts full valid payload", () => {
    expect(createCompanySchema.safeParse(base).success).toBe(true);
  });
  it("rejects invalid slug", () => {
    expect(createCompanySchema.safeParse({ ...base, slug: "Bad Slug!" }).success).toBe(false);
  });
  it("rejects missing currency", () => {
    const rest = { ...base } as Record<string, unknown>;
    delete rest.currency;
    expect(createCompanySchema.safeParse(rest).success).toBe(false);
  });
});

describe("customerSchema", () => {
  it("requires first_name and status", () => {
    expect(customerSchema.safeParse({ first_name: "Ana", status: "active" }).success).toBe(true);
    expect(customerSchema.safeParse({ status: "active" }).success).toBe(false);
    expect(customerSchema.safeParse({ first_name: "Ana", status: "zzz" }).success).toBe(false);
  });
});

describe("productSchema", () => {
  it("requires name and price >= 0", () => {
    expect(
      productSchema.safeParse({ name: "Mate", price: 100, track_stock: false }).success
    ).toBe(true);
    expect(
      productSchema.safeParse({ name: "Mate", price: -1, track_stock: false }).success
    ).toBe(false);
    expect(productSchema.safeParse({ price: 10 }).success).toBe(false);
  });
});

describe("serviceSchema", () => {
  it("requires name and duration_min >= 5", () => {
    expect(
      serviceSchema.safeParse({ name: "Corte", duration_min: 30, price: 500 }).success
    ).toBe(true);
    expect(
      serviceSchema.safeParse({ name: "Corte", duration_min: 0, price: 500 }).success
    ).toBe(false);
  });
});

describe("createOrderSchema", () => {
  const uuid = "11111111-1111-1111-1111-111111111111";
  it("requires customer and at least one item", () => {
    const ok = createOrderSchema.safeParse({
      customer_id: uuid,
      items: [
        {
          product_id: "",
          service_id: "",
          name: "Item",
          quantity: 2,
          unit_price: 10,
        },
      ],
    });
    expect(ok.success).toBe(true);

    const empty = createOrderSchema.safeParse({ customer_id: uuid, items: [] });
    expect(empty.success).toBe(false);
  });
  it("rejects invalid customer uuid", () => {
    const r = createOrderSchema.safeParse({
      customer_id: "not-a-uuid",
      items: [{ product_id: "", service_id: "", name: "X", quantity: 1, unit_price: 1 }],
    });
    expect(r.success).toBe(false);
  });
});

describe("bookingSchema", () => {
  const base = {
    customer_id: "11111111-1111-1111-1111-111111111111",
    service_id: "22222222-2222-2222-2222-222222222222",
    starts_at: "2026-12-10T10:00:00.000Z",
    ends_at: "2026-12-10T11:00:00.000Z",
  };
  it("accepts valid booking", () => {
    expect(bookingSchema.safeParse(base).success).toBe(true);
  });
  it("rejects ends_at before starts_at", () => {
    expect(
      bookingSchema.safeParse({ ...base, ends_at: "2026-12-10T09:00:00.000Z" }).success
    ).toBe(false);
  });
});

describe("inviteMemberSchema", () => {
  it("requires email and role_id uuid", () => {
    expect(
      inviteMemberSchema.safeParse({
        email: "x@y.co",
        role_id: "33333333-3333-3333-3333-333333333333",
      }).success
    ).toBe(true);
    expect(inviteMemberSchema.safeParse({ email: "x@y.co" }).success).toBe(false);
  });
});
