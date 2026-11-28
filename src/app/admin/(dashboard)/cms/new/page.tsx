import { auth } from "@/auth";
import { AdminPageHeader } from "@/components/admin/admin-page";
import { redirect } from "next/navigation";
import { canCreateCms } from "@/lib/rbac";
import type { Role } from "@prisma/client";
import { CmsDocumentForm } from "../document-form";

export const metadata = {
  title: "New CMS document",
  robots: { index: false, follow: false },
};

type NewCmsPageProps = {
  searchParams?: Record<string, string | string[] | undefined>;
};

export default async function NewCmsPage({ searchParams }: NewCmsPageProps) {
  const session = await auth();
  const role = session?.user?.role as Role;
  if (!canCreateCms(role)) {
    redirect("/admin/cms");
  }

  const rawSlug = searchParams?.slug;
  const rawTitle = searchParams?.title;
  const defaultSlug = typeof rawSlug === "string" ? rawSlug : undefined;
  const defaultTitle = typeof rawTitle === "string" ? rawTitle : undefined;

  return (
    <div className="pb-8">
      <AdminPageHeader
        backHref="/admin/cms"
        backLabel="Content"
        title="New document"
        description="Create a page, announcement or banner copy."
      />
      <CmsDocumentForm defaultSlug={defaultSlug} defaultTitle={defaultTitle} />
    </div>
  );
}
