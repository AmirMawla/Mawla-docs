"use client";

import { useState } from "react";
import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { Check, Copy } from "lucide-react";
import { CODE_BLOCK_LANGUAGES } from "@/lib/tiptap/lowlight-instance";

export function CodeBlockNode({
  node,
  updateAttributes,
  editor,
}: NodeViewProps) {
  const [copied, setCopied] = useState(false);
  const currentLang =
    typeof node.attrs.language === "string" && node.attrs.language
      ? node.attrs.language
      : "plaintext";

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(node.textContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <NodeViewWrapper className="mawlio-code-block-wrapper relative my-4 overflow-hidden rounded-lg border border-border bg-muted/55">
      <div
        contentEditable={false}
        className="flex items-center justify-between gap-2 border-b border-border/75 bg-muted/70 px-3 py-1.5 text-xs"
      >
        <select
          aria-label="Code language"
          value={currentLang}
          disabled={!editor.isEditable}
          onChange={(e) => updateAttributes({ language: e.target.value })}
          className="rounded border border-border/70 bg-background px-2 py-0.5 text-[11px] font-medium text-foreground focus:outline-none disabled:opacity-70"
        >
          {CODE_BLOCK_LANGUAGES.map((lang) => (
            <option key={lang.value} value={lang.value}>
              {lang.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded border border-border/70 bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {copied ? (
            <>
              <Check className="size-3 text-emerald-500" />
              Copied
            </>
          ) : (
            <>
              <Copy className="size-3" />
              Copy
            </>
          )}
        </button>
      </div>

      <pre className="mawlio-code-block !m-0 overflow-x-auto p-3.5 text-xs leading-relaxed">
        <NodeViewContent as={"code" as "div"} />
      </pre>
    </NodeViewWrapper>
  );
}

