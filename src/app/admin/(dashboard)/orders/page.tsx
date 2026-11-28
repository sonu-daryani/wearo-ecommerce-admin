import Link from "next/link";
import { redirect } from "next/navigation";
import type { OrderPaymentStatus, OrderStatus, Prisma, Role } from "@prisma/client";
import { SearchX, ShoppingCart } from "lucide-react";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { can } from "@/lib/rbac";
import { formatMoney, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/order-admin";
import { AdminPageHeader, AdminPanel, AdminTableThead } from "@/components/admin/admin-page";
import {
  EmptyState,
  FilterBar,
  OrderStatusBadge,
  Pagination,
  param,
  PaymentStatusBadge,
} from "@/components/admin/ui";

export const metadata = {
  title: "Orders",
  robots: { index: false, follow: false },
};

const PAGE_SIZE = 25;

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const session = await auth();
  const role = session?.user?.role as Role;
  if (!can(role, "order:read")) {
    redirect("/admin/forbidden");
  }

  const q = param(searchParams?.q);
  const rawStatus = param(searchParams?.status);
  const rawPayment = param(searchParams?.payment);
  const status = rawStatus in ORDER_STATUS_LABEL ? (rawStatus as OrderStatus) : undefined;
  const payment = rawPayment in PAYMENT_STATUS_LABEL ? (rawPayment as OrderPaymentStatus) : undefined;

  const where: Prisma.OrderWhereInput = {
    status,
    paymentStatus: payment,
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q, mode: "insensitive" } },
            { user: { is: { email: { contains: q, mode: "insensitive" } } } },
            { shipping: { path: ["email"], string_contains: q.toLowerCase() } },
          ],
        }
      : {}),
  };

  const total = await prisma.order.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(param(searchParams?.page), 10) || 1), totalPages);

  const orders = await prisma.order.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE,
    skip: (page - 1) * PAGE_SIZE,
    select: {
      id: true,
      orderNumber: true,
      status: true,
      paymentStatus: true,
      paymentMethod: true,
      paymentProvider: true,
      currencyCode: true,
      grandTotal: true,
      createdAt: true,
      user: { select: { email: true } },
      shipping: true,
    },
  });

  const filtered = Boolean(q || status || payment);
  const options = (labels: Record<string, string>) =>
    Object.entries(labels).map(([value, label]) => ({ value, label }));

  return (
    <div className="pb-8">
      <AdminPageHeader
        backHref="/admin/crm"
        backLabel="Store overview"
        title="Orders"
        description="Newest first. Search by order number or customer email."
      />

      <AdminPanel>
        <FilterBar
          path="/admin/orders"
          query={q}
          placeholder="Search order number or email"
          selects={[
            { name: "status", label: "Status", value: status ?? "", options: options(ORDER_STATUS_LABEL) },
            { name: "payment", label: "Payment", value: payment ?? "", options: options(PAYMENT_STATUS_LABEL) },
          ]}
        />
        {orders.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={SearchX}
              title="No matching orders"
              description="Try a different search or remove a filter."
              action={{ href: "/admin/orders", label: "Clear filters" }}
            />
          ) : (
            <EmptyState
              icon={ShoppingCart}
              title="No orders yet"
              description="Completed checkouts from the shop will appear here."
            />
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <AdminTableThead>
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                </tr>
              </AdminTableThead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => {
                  const ship = o.shipping as { email?: string; fullName?: string } | null;
                  const email = o.user?.email ?? ship?.email ?? "—";
                  return (
                    <tr key={o.id} className="transition-colors hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3">
                        <Link href={`/admin/orders/${o.id}`} className="font-semibold text-primary hover:underline">
                          {o.orderNumber}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {o.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                        </p>
                      </td>
                      <td className="max-w-[240px] px-4 py-3">
                        <p className="truncate text-slate-900">{ship?.fullName ?? "—"}</p>
                        <p className="truncate text-xs text-slate-500" title={email}>
                          {email}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <PaymentStatusBadge status={o.paymentStatus} />
                        <p className="mt-1 text-xs capitalize text-slate-500">
                          {o.paymentMethod}
                          {o.paymentProvider ? ` · ${o.paymentProvider}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={o.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                        {formatMoney(o.grandTotal, o.currencyCode)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          path="/admin/orders"
          params={{ q, status: status ?? "", payment: payment ?? "" }}
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
        />
      </AdminPanel>
    </div>
  );
}
