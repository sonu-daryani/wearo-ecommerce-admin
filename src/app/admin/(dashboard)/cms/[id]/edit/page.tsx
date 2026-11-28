import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { can } from "@/lib/rbac";
import type { Role } from "@prisma/client";
import { AdminPageHeader } from "@/components/admin/admin-page";
import { CmsDocumentForm } from "../../document-form";

export const metadata = {
  title: "Edit CMS",
  robots: { index: false, follow: false },
};

export default async function CmsEditPage({ params }: { params: { id: string } }) {
  const session = await auth();
  const role = session?.user?.role as Role;
  if (!can(role, "cms:write")) {
    redirect(`/admin/cms/${params.id}`);
  }

  const doc = await prisma.cmsDocument.findUnique({
    where: { id: params.id },
  });

  if (!doc) notFound();

  return (
    <div className="pb-8">
      <AdminPageHeader backHref={`/admin/cms/${doc.id}`} backLabel="View document" title={doc.title} />
      <CmsDocumentForm doc={doc} />
    </div>
  );
}
