import Link from "next/link";
import type { Role } from "@prisma/client";
import { ChevronDown, ExternalLink } from "lucide-react";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { canCreateCms } from "@/lib/rbac";
import { CMS_STOREFRONT_PAGE_GROUPS, flattenCmsStorefrontPages } from "@/lib/cms-storefront-pages";
import { AdminPanel } from "@/components/admin/admin-page";
import { Badge, PublishBadge, withQuery } from "@/components/admin/ui";

function storefrontOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_STOREFRONT_URL?.trim().replace(/\/$/, "");
  return raw || "http://localhost:3000";
}

/** Which storefront routes have published copy. Collapsed when everything is live. */
export async function StorefrontPagesPanel() {
  const session = await auth();
  const canCreate = canCreateCms(session?.user?.role as Role);

  const pages = flattenCmsStorefrontPages();
  const docs = await prisma.cmsDocument.findMany({
    where: { slug: { in: pages.map((p) => p.slug) } },
    select: { id: true, slug: true, published: true },
  });
  const bySlug = new Map(docs.map((d) => [d.slug, d]));
  const live = docs.filter((d) => d.published).length;
  const origin = storefrontOrigin();

  return (
    <AdminPanel>
      <details className="group" open={live < pages.length}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
          <span>
            <span className="block font-semibold text-slate-900">Storefront pages</span>
            <span className="block text-xs text-slate-500">
              {live} of {pages.length} pages have published content
            </span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="grid gap-6 border-t border-slate-200 p-4 sm:grid-cols-2">
          {CMS_STOREFRONT_PAGE_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{group.title}</h3>
              <ul className="divide-y divide-slate-100">
                {group.pages.map((p) => {
                  const doc = bySlug.get(p.slug);
                  return (
                    <li key={p.slug} className="flex items-center justify-between gap-2 py-2 text-sm">
                      {doc ? (
                        <Link href={`/admin/cms/${doc.id}`} className="truncate font-medium text-slate-900 hover:underline">
                          {p.label}
                        </Link>
                      ) : (
                        <span className="truncate text-slate-500">{p.label}</span>
                      )}
                      <span className="flex shrink-0 items-center gap-2">
                        {doc ? <PublishBadge published={doc.published} /> : <Badge>Missing</Badge>}
                        {!doc && canCreate ? (
                          <Link
                            href={withQuery("/admin/cms/new", { slug: p.slug, title: p.label })}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            Create
                          </Link>
                        ) : null}
                        <a
                          href={`${origin}${p.path}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${p.label} on the storefront`}
                          className="text-slate-400 hover:text-slate-900"
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden />
                        </a>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </details>
    </AdminPanel>
  );
}
