import Link from "next/link";
import type { ReactNode } from "react";
import { Search, type LucideIcon } from "lucide-react";
import type { OrderPaymentStatus, OrderStatus } from "@prisma/client";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/order-admin";
import { cn } from "@/lib/utils";
import { AdminTableFooter, adminBtnPrimary, adminBtnSecondary } from "./admin-page";

export const adminInput =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10";

type Tone = "green" | "amber" | "red" | "slate" | "blue";

const TONES: Record<Tone, string> = {
  green: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
  red: "bg-red-50 text-red-800 ring-red-600/20",
  slate: "bg-slate-100 text-slate-700 ring-slate-500/20",
  blue: "bg-sky-50 text-sky-800 ring-sky-600/20",
};

export function Badge({ tone = "slate", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        TONES[tone]
      )}
    >
      {children}
    </span>
  );
}

const ORDER_TONE: Record<OrderStatus, Tone> = {
  PENDING_PAYMENT: "amber",
  CONFIRMED: "green",
  CANCELLED: "red",
};

const PAYMENT_TONE: Record<OrderPaymentStatus, Tone> = {
  PENDING: "amber",
  PAID: "green",
  FAILED: "red",
  AWAITING_COD: "blue",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={ORDER_TONE[status]}>{ORDER_STATUS_LABEL[status]}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: OrderPaymentStatus }) {
  return <Badge tone={PAYMENT_TONE[status]}>{PAYMENT_STATUS_LABEL[status]}</Badge>;
}

export function PublishBadge({ published }: { published: boolean }) {
  return <Badge tone={published ? "green" : "amber"}>{published ? "Published" : "Draft"}</Badge>;
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <Icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
      </div>
      <p className="mt-2 truncate text-2xl font-bold tabular-nums text-slate-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </>
  );
  const box = "rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm";
  return href ? (
    <Link href={href} className={cn(box, "transition hover:border-slate-400 hover:shadow-md")}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="rounded-full bg-slate-100 p-3 text-slate-500">
        <Icon className="h-6 w-6" aria-hidden />
      </div>
      <p className="mt-3 font-semibold text-slate-900">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      {action ? (
        <Link href={action.href} className={cn(adminBtnSecondary, "mt-4")}>
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

/** Builds `/path?a=b`, dropping empty values. */
export function withQuery(path: string, params: Record<string, string | number | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && !(k === "page" && v === 1)) q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}

export type FilterSelect = {
  name: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
};

/** Server-side search + filters as a plain GET form, so results are shareable URLs. */
export function FilterBar({
  path,
  query,
  placeholder,
  selects = [],
}: {
  path: string;
  query: string;
  placeholder: string;
  selects?: FilterSelect[];
}) {
  const active = Boolean(query || selects.some((s) => s.value));
  return (
    <form
      action={path}
      role="search"
      key={[query, ...selects.map((s) => s.value)].join("|")}
      className="flex flex-col gap-2 border-b border-slate-200 p-3 sm:flex-row sm:flex-wrap sm:items-center"
    >
      <div className="relative min-w-0 flex-1 sm:min-w-[220px]">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
        <input
          type="search"
          name="q"
          defaultValue={query}
          placeholder={placeholder}
          aria-label={placeholder}
          className={cn(adminInput, "pl-9")}
        />
      </div>
      {selects.map((s) => (
        <select
          key={s.name}
          name={s.name}
          defaultValue={s.value}
          aria-label={s.label}
          className={cn(adminInput, "sm:w-auto")}
        >
          <option value="">{s.label}: all</option>
          {s.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ))}
      <button type="submit" className={cn(adminBtnPrimary, "rounded-lg py-2")}>
        Apply
      </button>
      {active ? (
        <Link href={path} className="px-2 text-sm font-medium text-slate-500 hover:text-slate-900">
          Clear
        </Link>
      ) : null}
    </form>
  );
}

export function Pagination({
  path,
  params,
  page,
  pageSize,
  total,
}: {
  path: string;
  params: Record<string, string>;
  page: number;
  pageSize: number;
  total: number;
}) {
  if (total === 0) return null;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = (page - 1) * pageSize + 1;
  const link = "rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium hover:bg-slate-50";
  return (
    <AdminTableFooter>
      <span>
        Showing {from}–{Math.min(page * pageSize, total)} of {total}
      </span>
      {totalPages > 1 ? (
        <div className="flex items-center gap-2">
          {page > 1 ? (
            <Link href={withQuery(path, { ...params, page: page - 1 })} className={link}>
              Previous
            </Link>
          ) : null}
          <span className="text-xs text-slate-500">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={withQuery(path, { ...params, page: page + 1 })} className={link}>
              Next
            </Link>
          ) : null}
        </div>
      ) : null}
    </AdminTableFooter>
  );
}

export function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}
