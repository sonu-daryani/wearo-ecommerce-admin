import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma, Role } from "@prisma/client";
import { SearchX, Users } from "lucide-react";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { can } from "@/lib/rbac";
import { formatMoney } from "@/lib/order-admin";
import { AdminPageHeader, AdminPanel, AdminTableThead } from "@/components/admin/admin-page";
import { Badge, EmptyState, FilterBar, Pagination, param, withQuery } from "@/components/admin/ui";

export const metadata = {
  title: "Customers",
  robots: { index: false, follow: false },
};

const PAGE_SIZE = 25;

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const session = await auth();
  const role = session?.user?.role as Role;
  if (!can(role, "customer:read")) {
    redirect("/admin/forbidden");
  }

  const q = param(searchParams?.q);
  const where: Prisma.UserWhereInput = {
    role: "CUSTOMER",
    ...(q
      ? {
          OR: [
            { email: { contains: q, mode: "insensitive" } },
            { name: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const total = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(param(searchParams?.page), 10) || 1), totalPages);

  const customers = await prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: PAGE_SIZE,
      skip: (page - 1) * PAGE_SIZE,
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        createdAt: true,
        image: true,
        orders: { select: { grandTotal: true, paymentStatus: true, currencyCode: true } },
      },
  });

  return (
    <div className="pb-8">
      <AdminPageHeader
        backHref="/admin/crm"
        backLabel="Store overview"
        title="Customers"
        description="Storefront accounts. Staff accounts are not listed."
      />

      <AdminPanel>
        <FilterBar path="/admin/customers" query={q} placeholder="Search name or email" />
        {customers.length === 0 ? (
          q ? (
            <EmptyState
              icon={SearchX}
              title="No matching customers"
              description="Try another name or email."
              action={{ href: "/admin/customers", label: "Clear search" }}
            />
          ) : (
            <EmptyState
              icon={Users}
              title="No customers yet"
              description="Sign-ups from the storefront appear here."
            />
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <AdminTableThead>
                <tr>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 text-right font-medium">Orders</th>
                  <th className="px-4 py-3 text-right font-medium">Paid total</th>
                </tr>
              </AdminTableThead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => {
                  const paid = c.orders
                    .filter((o) => o.paymentStatus === "PAID")
                    .reduce((sum, o) => sum + o.grandTotal, 0);
                  return (
                    <tr key={c.id} className="transition-colors hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {c.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={c.image} alt="" className="h-9 w-9 rounded-full bg-slate-100 object-cover" />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
                              {(c.name ?? c.email ?? "?").slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900">{c.name ?? "—"}</p>
                            <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              {c.email ? (
                                <a href={`mailto:${c.email}`} className="break-all hover:underline">
                                  {c.email}
                                </a>
                              ) : (
                                "—"
                              )}
                              {c.emailVerified ? <Badge tone="green">Verified</Badge> : null}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {c.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium" })}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {c.orders.length > 0 && c.email ? (
                          <Link
                            href={withQuery("/admin/orders", { q: c.email })}
                            className="font-medium text-primary hover:underline"
                          >
                            {c.orders.length} — view
                          </Link>
                        ) : (
                          <span className="text-slate-400">{c.orders.length}</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums text-slate-900">
                        {paid > 0 ? formatMoney(paid, c.orders[0].currencyCode) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination path="/admin/customers" params={{ q }} page={page} pageSize={PAGE_SIZE} total={total} />
      </AdminPanel>
    </div>
  );
}
