import { z } from "zod";

const email = z
  .string()
  .trim()
  .min(1, "El email es obligatorio")
  .email("Email inválido")
  .max(254);

const password = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(128);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "La contraseña es obligatoria"),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Ingresá tu nombre").max(120),
    email,
    password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export const createCompanySchema = z.object({
  name: z.string().trim().min(2, "Ingresá el nombre de la empresa").max(120),
  slug: z
    .string()
    .trim()
    .min(2, "Ingresá el slug")
    .max(60)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug inválido (solo minúsculas, números y guiones)"),
  template: z.string().min(1, "Elegí una plantilla"),
  currency: z.enum(["ARS", "USD", "EUR", "MXN", "CLP", "COP", "UYP", "BRL"]),
  timezone: z.string().min(1).max(80),
});

export const customerSchema = z.object({
  first_name: z.string().trim().min(1, "Ingresá el nombre").max(80),
  last_name: z.string().trim().max(80).optional().or(z.literal("")),
  email: email.optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  tax_id: z.string().trim().max(40).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  status: z.enum(["lead", "active", "inactive"]).default("active"),
});

export const productSchema = z.object({
  name: z.string().trim().min(1, "Ingresá el nombre").max(160),
  description: z.string().trim().max(4000).optional().or(z.literal("")),
  sku: z.string().trim().max(64).optional().or(z.literal("")),
  brand: z.string().trim().max(80).optional().or(z.literal("")),
  price: z.coerce.number().min(0, "Precio inválido"),
  cost: z.coerce.number().min(0, "Costo inválido").default(0),
  stock_qty: z.coerce.number().min(0).default(0),
  low_stock_threshold: z.coerce.number().min(0).default(0),
  track_stock: z.coerce.boolean().default(true),
  is_active: z.coerce.boolean().default(true),
  is_featured: z.coerce.boolean().default(false),
  category_id: z.string().uuid().optional().or(z.literal("")),
});

export const serviceSchema = z.object({
  name: z.string().trim().min(1, "Ingresá el nombre").max(160),
  description: z.string().trim().max(4000).optional().or(z.literal("")),
  duration_min: z.coerce.number().int().min(5, "Mínimo 5 minutos").max(1440),
  price: z.coerce.number().min(0, "Precio inválido"),
  requirements: z.string().trim().max(2000).optional().or(z.literal("")),
  is_active: z.coerce.boolean().default(true),
  category_id: z.string().uuid().optional().or(z.literal("")),
});

export const orderItemSchema = z.object({
  product_id: z.string().uuid().optional().or(z.literal("")),
  service_id: z.string().uuid().optional().or(z.literal("")),
  name: z.string().trim().min(1),
  quantity: z.coerce.number().positive(),
  unit_price: z.coerce.number().min(0),
});

export const createOrderSchema = z.object({
  customer_id: z.string().uuid("Elegí un cliente"),
  status: z
    .enum(["draft", "pending", "confirmed", "preparing", "ready", "completed", "cancelled"])
    .default("pending"),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  branch_id: z.string().uuid().optional().or(z.literal("")),
  items: z.array(orderItemSchema).min(1, "Agregá al menos un ítem"),
});

export const bookingSchema = z
  .object({
    customer_id: z.string().uuid("Elegí un cliente"),
    service_id: z.string().uuid().optional().or(z.literal("")),
    branch_id: z.string().uuid().optional().or(z.literal("")),
    staff_member_id: z.string().uuid().optional().or(z.literal("")),
    starts_at: z.string().min(1, "Elegí fecha y hora de inicio"),
    ends_at: z.string().min(1, "Elegí fecha y hora de fin"),
    notes: z.string().trim().max(2000).optional().or(z.literal("")),
    status: z
      .enum(["pending", "confirmed", "completed", "cancelled", "no_show"])
      .default("pending"),
  })
  .refine((d) => new Date(d.ends_at) > new Date(d.starts_at), {
    message: "La fecha de fin debe ser posterior al inicio",
    path: ["ends_at"],
  });

export const settingsSchema = z.object({
  name: z.string().trim().min(2).max(120),
  legal_name: z.string().trim().max(160).optional().or(z.literal("")),
  email: email.optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  website: z.string().trim().max(200).optional().or(z.literal("")),
  currency: z.enum(["ARS", "USD", "EUR", "MXN", "CLP", "COP", "UYP", "BRL"]),
  timezone: z.string().min(1).max(80),
  locale: z.string().min(2).max(20),
  primary_color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color inválido (formato #RRGGBB)"),
  booking_cancel_hours: z.coerce.number().int().min(0).max(720),
});

export const inviteMemberSchema = z.object({
  email,
  role_id: z.string().uuid("Elegí un rol"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type CustomerInput = z.infer<typeof customerSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type ServiceInput = z.infer<typeof serviceSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type BookingInput = z.infer<typeof bookingSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;
