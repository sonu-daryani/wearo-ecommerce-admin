import Link from "next/link";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { can } from "@/lib/rbac";
import type { Role } from "@prisma/client";
import { redirect } from "next/navigation";
import { getCompanySettings } from "@/lib/company-settings";
import { getPaymentSetupChecklist } from "@/lib/payment-setup-checklist";
import { formatMoney } from "@/lib/order-admin";
import { PaymentSetupChecklist } from "./payment-setup-checklist";
import {
  adminBtnSecondary,
  AdminPageHeader,
  AdminPanel,
  AdminTableThead,
} from "@/components/admin/admin-page";
import { EmptyState, OrderStatusBadge, PaymentStatusBadge, StatCard } from "@/components/admin/ui";
import { IndianRupee, Receipt, ShoppingCart, Users, Wallet } from "lucide-react";

export const metadata = {
  title: "Store overview",
  robots: { index: false, follow: false },
};

export default async function CrmPage() {
  const session = await auth();
  const role = session?.user?.role as Role;
  if (!can(role, "order:read") || !can(role, "customer:read")) {
    redirect("/admin/forbidden");
  }

  const [orderCount, customerCount, paid, cod, average, recent, settings] = await Promise.all([
    prisma.order.count(),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { grandTotal: true } }),
    prisma.order.aggregate({
      where: { paymentStatus: "AWAITING_COD", status: { not: "CANCELLED" } },
      _sum: { grandTotal: true },
      _count: true,
    }),
    prisma.order.aggregate({ where: { status: { not: "CANCELLED" } }, _avg: { grandTotal: true } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        paymentStatus: true,
        grandTotal: true,
        currencyCode: true,
        createdAt: true,
      },
    }),
    getCompanySettings(),
  ]);

  // Totals are shown in the currency orders were actually placed in (latest order), not just the setting.
  const currency = recent[0]?.currencyCode ?? settings.currencyCode;
  const money = (n: number | null) => formatMoney(n ?? 0, currency, settings.currencyLocale);

  return (
    <div className="space-y-6 pb-8">
      <AdminPageHeader
        backHref="/admin"
        backLabel="Dashboard"
        title="Store overview"
        description="Revenue, orders and customers at a glance."
        className="mb-0"
      />

      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Paid revenue"
          value={money(paid._sum.grandTotal)}
          hint={`Average order ${money(average._avg.grandTotal)}`}
          icon={IndianRupee}
          href="/admin/orders?payment=PAID"
        />
        <StatCard
          label="Cash to collect"
          value={money(cod._sum.grandTotal)}
          hint={`${cod._count} cash-on-delivery order${cod._count === 1 ? "" : "s"}`}
          icon={Wallet}
          href="/admin/orders?payment=AWAITING_COD"
        />
        <StatCard label="Orders" value={orderCount} hint="All statuses" icon={ShoppingCart} href="/admin/orders" />
        <StatCard label="Customers" value={customerCount} hint="Storefront accounts" icon={Users} href="/admin/customers" />
      </section>

      <AdminPanel>
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <h2 className="font-semibold text-slate-900">Recent orders</h2>
          <Link href="/admin/orders" className={adminBtnSecondary + " py-1.5 text-xs"}>
            View all
          </Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No orders yet"
            description="Completed checkouts from the shop will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <AdminTableThead>
                <tr>
                  <th className="px-4 py-2.5 font-medium">Order</th>
                  <th className="px-4 py-2.5 font-medium">Date</th>
                  <th className="px-4 py-2.5 font-medium">Payment</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 text-right font-medium">Total</th>
                </tr>
              </AdminTableThead>
              <tbody className="divide-y divide-slate-100">
                {recent.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <Link href={`/admin/orders/${o.id}`} className="font-semibold text-primary hover:underline">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">
                      {o.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium" })}
                    </td>
                    <td className="px-4 py-2.5">
                      <PaymentStatusBadge status={o.paymentStatus} />
                    </td>
                    <td className="px-4 py-2.5">
                      <OrderStatusBadge status={o.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums">
                      {formatMoney(o.grandTotal, o.currencyCode)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanel>

      <PaymentSetupChecklist summary={getPaymentSetupChecklist(settings)} canEditPayment={can(role, "cms:write")} />
    </div>
  );
}
