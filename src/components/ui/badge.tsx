import * as React from "react";
import { cn } from "@/lib/utils";

type Tone =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "brand";

const tones: Record<Tone, string> = {
  default:
    "bg-zinc-100 text-zinc-700 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700",
  success:
    "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-900",
  warning:
    "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-900",
  danger:
    "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950 dark:text-red-300 dark:ring-red-900",
  info:
    "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:ring-sky-900",
  brand:
    "bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950 dark:text-indigo-300 dark:ring-indigo-900",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

export function Badge({ className, tone = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        tones[tone],
        className
      )}
      {...props}
    />
  );
}

/** Map common domain statuses to badge tones. */
export function statusTone(status: string): Tone {
  switch (status) {
    case "completed":
    case "active":
    case "confirmed":
    case "paid":
      return "success";
    case "pending":
    case "draft":
    case "lead":
      return "warning";
    case "cancelled":
    case "inactive":
    case "no_show":
    case "failed":
      return "danger";
    case "preparing":
    case "ready":
      return "info";
    default:
      return "default";
  }
}
