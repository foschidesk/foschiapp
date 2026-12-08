import Link from "next/link";
import { getAppName } from "@/lib/env";
import {
  Boxes,
  CalendarCheck,
  Users,
  ShoppingCart,
  Sparkles,
  ShieldCheck,
  LayoutDashboard,
  Zap,
} from "lucide-react";

export const metadata = {
  title: "Plataforma empresarial universal",
  description:
    "Clientes, productos, servicios, pedidos, reservas, inventario y más — configurable para cualquier rubro.",
};

const FEATURES = [
  {
    icon: Users,
    title: "Clientes y CRM",
    text: "Gestión de clientes, prospectos, seguimiento e historial comercial.",
  },
  {
    icon: Boxes,
    title: "Productos y servicios",
    text: "Catálogos con categorías, variantes, precios, costos y stock.",
  },
  {
    icon: ShoppingCart,
    title: "Pedidos y ventas",
    text: "Creá pedidos, registrá pagos, generá comprobantes y estados.",
  },
  {
    icon: CalendarCheck,
    title: "Reservas y agenda",
    text: "Turnos con disponibilidad, prevención de superposiciones y recordatorios.",
  },
  {
    icon: LayoutDashboard,
    title: "Dashboard configurable",
    text: "Indicadores de ventas, actividad reciente y comparación de períodos.",
  },
  {
    icon: ShieldCheck,
    title: "Multiempresa y roles",
    text: "Aislamiento total por empresa con RBAC y auditoría integrada.",
  },
  {
    icon: Zap,
    title: "Automatizaciones",
    text: "Motor de eventos durable con reintentos, idempotencia y límites.",
  },
  {
    icon: Sparkles,
    title: "Capa de IA desacoplada",
    text: "Agentes por empresa con herramientas, límites y aprobación humana.",
  },
];

const TEMPLATES = [
  "Comercio minorista",
  "Gastronomía",
  "Barbería",
  "Peluquería",
  "Salud y bienestar",
  "Servicios técnicos",
  "Servicios profesionales",
  "Educación",
  "Alquileres",
  "Eventos",
  "Distribución",
  "E-commerce",
];

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span
              aria-hidden
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand,#4f46e5)] text-sm font-bold text-white"
            >
              F
            </span>
            <span className="text-zinc-900 dark:text-zinc-50">
              {getAppName()}
            </span>
          </Link>
          <nav className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100 sm:block"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/register"
              className="inline-flex h-9 items-center rounded-lg bg-[var(--brand,#4f46e5)] px-4 text-sm font-medium text-white shadow-sm hover:opacity-90"
            >
              Crear cuenta
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-24">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          <Sparkles aria-hidden className="h-3.5 w-3.5" />
          Plataforma SaaS modular · multiempresa
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-50">
          El sistema operativo para tu negocio —{" "}
          <span className="text-[var(--brand,#4f46e5)]">
            configurable a tu rubro
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base text-zinc-600 sm:text-lg dark:text-zinc-400">
          Registrá tu empresa, activá los módulos que necesitás y trabajá con
          clientes, productos, servicios, pedidos y reservas desde un solo
          lugar. Sin importar tu rubro.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/register"
            className="inline-flex h-12 items-center rounded-lg bg-[var(--brand,#4f46e5)] px-8 text-sm font-semibold text-white shadow-sm hover:opacity-90"
          >
            Empezar gratis
          </Link>
          <Link
            href="/login"
            className="inline-flex h-12 items-center rounded-lg border border-zinc-300 bg-white px-8 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            Ya tengo cuenta
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-zinc-100 bg-zinc-50/60 py-16 dark:border-zinc-800 dark:bg-zinc-900/40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold text-zinc-900 sm:text-3xl dark:text-zinc-50">
            Todo lo que tu negocio necesita
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm text-zinc-500 dark:text-zinc-400">
            Módulos que se activan según tu modelo de negocio. Vos definís qué
            usás.
          </p>
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <f.icon
                  aria-hidden
                  className="mb-3 h-5 w-5 text-[var(--brand,#4f46e5)]"
                />
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {f.title}
                </h3>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {f.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Templates */}
      <section className="py-16">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <h2 className="text-2xl font-bold text-zinc-900 sm:text-3xl dark:text-zinc-50">
            Plantillas para cada rubro
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-500 dark:text-zinc-400">
            Empezá con una plantilla y personalizala: módulos, estados,
            formularios y automatizaciones sugeridas.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {TEMPLATES.map((t) => (
              <span
                key={t}
                className="rounded-full border border-zinc-200 bg-white px-4 py-1.5 text-sm text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-zinc-100 bg-zinc-900 py-16 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Creá tu empresa en minutos
          </h2>
          <p className="mt-3 text-sm text-zinc-400">
            Sin tarjeta de crédito. Configurá tus datos, elegí tu plantilla y
            empezá a operar.
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex h-12 items-center rounded-lg bg-white px-8 text-sm font-semibold text-zinc-900 hover:bg-zinc-100"
          >
            Crear cuenta gratis
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200 py-8 dark:border-zinc-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-zinc-500 sm:flex-row sm:px-6 dark:text-zinc-400">
          <span>
            © {new Date().getFullYear()} {getAppName()}
          </span>
          <span className="flex gap-4">
            <Link href="/login" className="hover:underline">
              Iniciar sesión
            </Link>
            <Link href="/register" className="hover:underline">
              Crear cuenta
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
