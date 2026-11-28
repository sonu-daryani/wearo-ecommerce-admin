import Link from "next/link";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { canEditCms } from "@/lib/rbac";
import type { Role } from "@prisma/client";
import { sanitizeRichHtml } from "@/lib/sanitize-rich-html";
import { adminBtnPrimary, adminBtnSecondary, AdminPageHeader, AdminPanel } from "@/components/admin/admin-page";
import { Badge, PublishBadge } from "@/components/admin/ui";
import { flattenCmsStorefrontPages } from "@/lib/cms-storefront-pages";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function CmsViewPage({ params }: { params: { id: string } }) {
  const session = await auth();
  const role = session?.user?.role as Role;
  const canEdit = canEditCms(role);

  const doc = await prisma.cmsDocument.findUnique({
    where: { id: params.id },
    include: { author: { select: { email: true, name: true } } },
  });

  if (!doc) notFound();

  const storefront =
    process.env.NEXT_PUBLIC_STOREFRONT_URL?.trim().replace(/\/$/, "") || "http://localhost:3000";
  const page = flattenCmsStorefrontPages().find((p) => p.slug === doc.slug);

  return (
    <div className="pb-8">
      <AdminPageHeader
        backHref="/admin/cms"
        backLabel="Content"
        title={doc.title}
        description={<span className="font-mono text-xs">{doc.slug}</span>}
        actions={
          <>
            {page && doc.published ? (
              <a href={`${storefront}${page.path}`} target="_blank" rel="noopener noreferrer" className={adminBtnSecondary}>
                Open on storefront
              </a>
            ) : null}
            {canEdit ? (
              <Link href={`/admin/cms/${doc.id}/edit`} className={adminBtnPrimary}>
                Edit
              </Link>
            ) : null}
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-600">
        <PublishBadge published={doc.published} />
        <span>{doc.type.replace("_", " ").toLowerCase()}</span>
        <span aria-hidden>·</span>
        <span>Updated {doc.updatedAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
        <span aria-hidden>·</span>
        <span>{doc.author.name ?? doc.author.email ?? "—"}</span>
        {!canEdit ? <Badge>Read-only for your role</Badge> : null}
      </div>

      <AdminPanel padded>
        {doc.summary ? (
          <p className="mb-5 border-l-4 border-primary pl-4 text-slate-700">{doc.summary}</p>
        ) : null}
        <div
          className="cms-html-preview max-w-none text-sm leading-relaxed text-slate-800 [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-slate-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:text-base [&_h3]:font-semibold [&_li]:my-0.5 [&_ol]:my-2 [&_p]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-900 [&_pre]:p-3 [&_pre]:text-slate-100 [&_ul]:my-2"
          dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(doc.content) }}
        />
      </AdminPanel>
    </div>
  );
}
