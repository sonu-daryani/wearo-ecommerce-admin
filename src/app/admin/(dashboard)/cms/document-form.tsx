"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import type { CmsDocument } from "@prisma/client";
import { useAdminFormToast } from "@/hooks/use-admin-form-toast";
import { CmsRichTextField } from "@/components/admin/cms-rich-text-field";
import { adminBtnPrimary, adminBtnSecondary, AdminPanel } from "@/components/admin/admin-page";
import { adminInput } from "@/components/admin/ui";
import { flattenCmsStorefrontPages } from "@/lib/cms-storefront-pages";
import { createCmsDocument, updateCmsDocument, type FormState } from "./actions";

const initial: FormState = {};
const label = "mb-1 block text-sm font-medium text-slate-700";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

function Submit({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={adminBtnPrimary + " w-full disabled:opacity-50"}>
      {pending ? "Saving…" : children}
    </button>
  );
}

/** One editor for both "new" and "edit": content on the left, publishing settings on the right. */
export function CmsDocumentForm({
  doc,
  defaultSlug = "",
  defaultTitle = "",
}: {
  doc?: CmsDocument;
  defaultSlug?: string;
  defaultTitle?: string;
}) {
  const [state, action] = useFormState(doc ? updateCmsDocument : createCmsDocument, initial);
  useAdminFormToast(state, { successMessage: doc ? "Document saved" : "Document created" });

  const [title, setTitle] = useState(doc?.title ?? defaultTitle);
  const [slug, setSlug] = useState(doc?.slug ?? defaultSlug);
  const [summary, setSummary] = useState(doc?.summary ?? "");
  const [published, setPublished] = useState(doc?.published ?? false);
  const [dirty, setDirty] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const effectiveSlug = slug || slugify(title);
  const storefrontPage = flattenCmsStorefrontPages().find((p) => p.slug === effectiveSlug);

  // ⌘S / Ctrl+S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        form.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (state.toastAt) setDirty(false);
  }, [state.toastAt]);

  return (
    <form
      ref={form}
      action={action}
      onInput={() => setDirty(true)}
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]"
    >
      {doc ? <input type="hidden" name="id" value={doc.id} /> : null}

      <AdminPanel padded className="space-y-5 overflow-visible">
        {state.error ? (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {state.error}
          </p>
        ) : null}
        <div>
          <label htmlFor="title" className={label}>
            Title *
          </label>
          <input
            id="title"
            name="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={adminInput + " text-base font-semibold"}
          />
        </div>
        <div>
          <label htmlFor="summary" className={label}>
            Summary
          </label>
          <textarea
            id="summary"
            name="summary"
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className={adminInput}
          />
          <p className="mt-1 text-xs text-slate-500">
            One or two sentences shown under the heading. {summary.length} characters.
          </p>
        </div>
        <div>
          <span id="cms-content-label" className={label}>
            Content
          </span>
          <CmsRichTextField
            key={doc?.id ?? "new"}
            name="content"
            defaultHtml={doc?.content ?? ""}
            aria-labelledby="cms-content-label"
            onDirty={() => setDirty(true)}
          />
        </div>
      </AdminPanel>

      <AdminPanel padded className="space-y-5 p-5 sm:p-5 lg:sticky lg:top-6">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="published"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300"
          />
          <span>
            <span className="block text-sm font-medium text-slate-900">
              {published ? "Published" : "Draft"}
            </span>
            <span className="block text-xs text-slate-500">
              {published ? "Visible on the storefront after saving." : "Only visible here in the admin."}
            </span>
          </span>
        </label>

        <div>
          <label htmlFor="slug" className={label}>
            URL key (slug)
          </label>
          <input
            id="slug"
            name="slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
            placeholder={slugify(title) || "made-from-title"}
            className={adminInput + " font-mono"}
          />
          <p className="mt-1 text-xs text-slate-500">
            {storefrontPage
              ? `Shows on the storefront page ${storefrontPage.path}.`
              : "Lowercase letters, numbers and hyphens."}
          </p>
        </div>

        <div>
          <label htmlFor="type" className={label}>
            Type
          </label>
          <select id="type" name="type" defaultValue={doc?.type ?? "PAGE"} className={adminInput}>
            <option value="PAGE">Page</option>
            <option value="ANNOUNCEMENT">Announcement</option>
            <option value="BANNER_COPY">Banner copy</option>
          </select>
        </div>

        <div className="space-y-2 border-t border-slate-100 pt-4">
          <Submit>{doc ? "Save changes" : published ? "Create and publish" : "Save draft"}</Submit>
          <Link href={doc ? `/admin/cms/${doc.id}` : "/admin/cms"} className={adminBtnSecondary + " w-full"}>
            Cancel
          </Link>
          <p className="text-center text-xs text-slate-500" aria-live="polite">
            {dirty ? "Unsaved changes" : "⌘S / Ctrl+S to save"}
          </p>
        </div>
      </AdminPanel>
    </form>
  );
}
