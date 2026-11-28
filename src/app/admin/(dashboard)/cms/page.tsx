import Link from "next/link";
import type { CmsType, Prisma, Role } from "@prisma/client";
import { FileText, SearchX } from "lucide-react";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import {
  adminBtnPrimary,
  adminBtnSecondary,
  AdminPageHeader,
  AdminPanel,
  AdminTableThead,
} from "@/components/admin/admin-page";
import { Badge, EmptyState, FilterBar, Pagination, param, PublishBadge } from "@/components/admin/ui";
import { can, canCreateCms, canEditCms } from "@/lib/rbac";
import { DeleteCmsButton } from "./delete-cms-button";
import { StorefrontPagesPanel } from "./storefront-pages-panel";

export const metadata = {
  title: "CMS",
  robots: { index: false, follow: false },
};

const PAGE_SIZE = 20;
const TYPE_LABEL: Record<CmsType, string> = {
  PAGE: "Page",
  ANNOUNCEMENT: "Announcement",
  BANNER_COPY: "Banner copy",
};

export default async function AdminCmsListPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const session = await auth();
  const role = session?.user?.role as Role;
  const canCreate = canCreateCms(role);
  const canEdit = canEditCms(role);
  const canDelete = can(role, "cms:delete");

  const q = param(searchParams?.q);
  const rawStatus = param(searchParams?.status);
  const status = rawStatus === "published" || rawStatus === "draft" ? rawStatus : "";
  const rawType = param(searchParams?.type);
  const type = rawType in TYPE_LABEL ? (rawType as CmsType) : undefined;

  const where: Prisma.CmsDocumentWhereInput = {
    type,
    published: status ? status === "published" : undefined,
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const total = await prisma.cmsDocument.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(param(searchParams?.page), 10) || 1), totalPages);

  const docs = await prisma.cmsDocument.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: PAGE_SIZE,
    skip: (page - 1) * PAGE_SIZE,
  });

  const filtered = Boolean(q || status || type);

  return (
    <div className="space-y-6 pb-8">
      <AdminPageHeader
        backHref="/admin"
        backLabel="Dashboard"
        title="Content"
        description="Pages, announcements and banner copy shown on the storefront."
        className="mb-0"
        actions={
          <>
            <Link href="/admin/cms/site-images" className={adminBtnSecondary}>
              Site images
            </Link>
            {canCreate ? (
              <Link href="/admin/cms/new" className={adminBtnPrimary}>
                New document
              </Link>
            ) : null}
          </>
        }
      />

      {!canEdit ? (
        <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">
          Your role can view{canCreate ? " and create" : ""} content. Editing existing documents needs an
          editor or admin.
        </p>
      ) : null}

      <AdminPanel>
        <FilterBar
          path="/admin/cms"
          query={q}
          placeholder="Search title or slug"
          selects={[
            {
              name: "status",
              label: "Status",
              value: status,
              options: [
                { value: "published", label: "Published" },
                { value: "draft", label: "Draft" },
              ],
            },
            {
              name: "type",
              label: "Type",
              value: type ?? "",
              options: Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label })),
            },
          ]}
        />
        {docs.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={SearchX}
              title="No matching documents"
              description="Try a different search or remove a filter."
              action={{ href: "/admin/cms", label: "Clear filters" }}
            />
          ) : (
            <EmptyState
              icon={FileText}
              title="No documents yet"
              description="Create your first page or announcement."
              action={canCreate ? { href: "/admin/cms/new", label: "New document" } : undefined}
            />
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <AdminTableThead>
                <tr>
                  <th className="px-4 py-3 font-medium">Document</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </AdminTableThead>
              <tbody className="divide-y divide-slate-100">
                {docs.map((d) => (
                  <tr key={d.id} className="transition-colors hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/cms/${d.id}`} className="font-semibold text-slate-900 hover:underline">
                        {d.title}
                      </Link>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">{d.slug}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge>{TYPE_LABEL[d.type]}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <PublishBadge published={d.published} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {d.updatedAt.toLocaleDateString("en-IN", { dateStyle: "medium" })}
                    </td>
                    <td className="space-x-3 whitespace-nowrap px-4 py-3 text-right">
                      <Link href={`/admin/cms/${d.id}`} className="font-medium text-primary hover:underline">
                        View
                      </Link>
                      {canEdit ? (
                        <Link href={`/admin/cms/${d.id}/edit`} className="font-medium text-slate-700 hover:underline">
                          Edit
                        </Link>
                      ) : null}
                      {canDelete ? <DeleteCmsButton id={d.id} /> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          path="/admin/cms"
          params={{ q, status, type: type ?? "" }}
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
        />
      </AdminPanel>

      <StorefrontPagesPanel />
    </div>
  );
}
