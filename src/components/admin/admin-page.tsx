import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/** Page intro: back link, title, description, optional header actions (buttons). */
export function AdminPageHeader({
  backHref,
  backLabel,
  title,
  description,
  actions,
  className,
}: {
  backHref: string;
  backLabel: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-6", className)}>
      <Link
        href={backHref}
        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden />
        {backLabel}
      </Link>
      <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          {description ? (
            <div className="mt-1 max-w-2xl text-sm text-slate-600">{description}</div>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}

/** White panel with consistent radius — tables, read-only blocks, or wrap forms. */
export function AdminPanel({
  children,
  className,
  padded,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm",
        padded && "p-6 sm:p-8",
        className
      )}
    >
      {children}
    </div>
  );
}

export function AdminTableThead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-slate-200 bg-slate-50/95 text-slate-600">{children}</thead>
  );
}

/** Muted footer strip under tables (pagination, counts). */
export function AdminTableFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
      {children}
    </div>
  );
}

/** Primary / secondary button styles for header actions */
export const adminBtnPrimary =
  "inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-2.5 text-center text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-800";
export const adminBtnSecondary =
  "inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-5 py-2.5 text-center text-sm font-medium text-slate-800 shadow-sm transition-colors hover:bg-slate-50";
