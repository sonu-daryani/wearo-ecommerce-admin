"use client";

import { useState } from "react";
import { RichTextEditor } from "./rich-text-editor";

/** Hidden input + TipTap for CMS server actions (`name="content"`). */
export function CmsRichTextField({
  name,
  defaultHtml,
  "aria-labelledby": ariaLabelledby,
  onDirty,
}: {
  name: string;
  defaultHtml: string;
  /** Associate with the visible label for accessibility. */
  "aria-labelledby"?: string;
  onDirty?: () => void;
}) {
  const [html, setHtml] = useState(defaultHtml);

  return (
    <>
      <input type="hidden" name={name} value={html} />
      <RichTextEditor
        value={html}
        onChange={(next) => {
          setHtml(next);
          onDirty?.();
        }}
        aria-labelledby={ariaLabelledby}
      />
    </>
  );
}
