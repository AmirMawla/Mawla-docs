"use client";

import { useState } from "react";
import {
  Check,
  Code2,
  FileDown,
  FolderKanban,
  GitPullRequest,
  History,
  Layers,
  Lock,
  Sigma,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const WORKFLOW_TABS = [
  {
    id: "engineering",
    label: "Engineering RFCs",
    title: "Architecture decisions backed by math, code, and peer review",
    description:
      "Draft technical specifications with syntax-highlighted code blocks, KaTeX equations, resizable comparison tables, and anchored inline feedback.",
    highlights: [
      "Lowlight syntax highlighting with instant language selector",
      "Commenter RBAC lets reviewers suggest changes safely",
      "Auto-updating heading outline & anchored bookmarks",
    ],
  },
  {
    id: "product",
    label: "Product Specs",
    title: "Align design, engineering, and leadership in a single canvas",
    description:
      "Share restricted or link-accessible drafts, track edits in Suggesting mode, and watch teammates navigate live with Follow Collaborator sync.",
    highlights: [
      "4 granular permission levels: Owner, Editor, Commenter, Viewer",
      "Real-time presence with active collaborator viewport following",
      "Non-destructive named snapshots & one-click version restore",
    ],
  },
  {
    id: "operations",
    label: "Reports & Docs",
    title: "True page breaks that print cleanly to PDF and Word",
    description:
      "Write against accurate US Letter, A4, or Legal dimensions with custom margins, running headers and footers, and instant DOCX or HTML export.",
    highlights: [
      "Round-trip .docx & .html import alongside Markdown",
      "Export cleanly to Word (.docx), PDF, HTML, or Markdown",
      "Structured folders, starred items, tags, and Trash recovery",
    ],
  },
] as const;

type WorkflowId = (typeof WORKFLOW_TABS)[number]["id"];

function WorkflowCanvasPreview({ id }: { id: WorkflowId }) {
  if (id === "engineering") {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-border/80 bg-background/90 p-3.5 shadow-2xs">
          <div className="mb-2 flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <Code2 className="size-3.5 text-primary" />
              sync-protocol.ts
            </span>
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">
              TypeScript
            </span>
          </div>
          <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-foreground/90">
            <code>
              <span className="text-teal-600 dark:text-teal-400">const</span>{" "}
              delta = Y.encodeStateAsUpdate(doc, vector);
              {"\n"}
              <span className="text-teal-600 dark:text-teal-400">await</span>{" "}
              transport.broadcast(roomId, delta);
            </code>
          </pre>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-border/80 bg-background/90 p-3">
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
              <Sigma className="size-3 text-primary" />
              Sync Bound
            </span>
            <p className="mt-1 font-mono text-xs font-semibold text-foreground">
              p95(Δ) &le; 28 ms
            </p>
          </div>
          <div className="rounded-xl border border-border/80 bg-background/90 p-3">
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
              <Sparkles className="size-3 text-primary" />
              Outline Spy
            </span>
            <p className="mt-1 truncate text-xs font-medium text-foreground">
              2. Edge Failover
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (id === "product") {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-teal-500/30 bg-background/90 p-3.5 shadow-2xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
              <GitPullRequest className="size-3.5" />
              Suggesting · Sara (Commenter)
            </span>
            <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
              Tracked
            </Badge>
          </div>
          <p className="text-xs leading-relaxed text-foreground/90">
            Target launch latency is{" "}
            <span className="rounded bg-rose-500/15 px-1 text-rose-700 line-through dark:text-rose-300">
              under 120ms
            </span>{" "}
            <span className="rounded border-b-2 border-teal-500 bg-teal-500/15 px-1 font-medium text-teal-800 dark:text-teal-200">
              under 30ms p95 globally
            </span>
            .
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-border/80 bg-background/90 p-3">
            <span className="text-[10px] font-medium text-muted-foreground">
              Share Permissions
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {(["Owner", "Editor", "Commenter", "Viewer"] as const).map((r) => (
                <span
                  key={r}
                  className="rounded-md border border-border/70 bg-muted/45 px-1.5 py-0.5 text-[10px] font-medium text-foreground"
                >
                  {r}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-border/80 bg-background/90 p-3">
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
              <History className="size-3 text-primary" />
              Snapshots
            </span>
            <p className="mt-1.5 text-xs font-medium text-foreground">
              v14 · Design Sign-off
            </p>
            <p className="text-[10px] text-muted-foreground">
              1-click safe restore
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-border/80 bg-[var(--doc-paper)] p-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-border/60 pb-2 text-[10px] text-muted-foreground">
          <span>Q4 Operations Report</span>
          <span className="font-mono">US Letter · Page 1 of 4</span>
        </div>
        <div className="mt-3 space-y-1.5">
          <p className="text-xs font-semibold text-foreground">
            Executive Summary &amp; Print Margin Fidelity
          </p>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Accurate 8.5&quot; × 11&quot; pagination, custom 1in margins, and
            running page numbers carry cleanly into every exported deliverable.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-border/80 bg-background/90 p-3">
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
            <FileDown className="size-3 text-primary" />
            Export Formats
          </span>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {[".DOCX", ".PDF", ".HTML", ".MD"].map((fmt) => (
              <span
                key={fmt}
                className="rounded border border-primary/25 bg-primary/8 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary"
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-border/80 bg-background/90 p-3">
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
            <FolderKanban className="size-3 text-primary" />
            Drive Structure
          </span>
          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-foreground">
            <Layers className="size-3 text-muted-foreground" />
            Reports / Q4 Review
          </p>
        </div>
      </div>
    </div>
  );
}

export function WorkflowShowcase() {
  const [activeWorkflow, setActiveWorkflow] = useState<WorkflowId>("engineering");

  const selectedWorkflow =
    WORKFLOW_TABS.find((w) => w.id === activeWorkflow) ?? WORKFLOW_TABS[0];

  return (
    <section id="workflows" className="scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-primary uppercase">
              Tailored Workflows
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
              Built for real engineering and product teams
            </h2>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Choose the workflow your team writes most and start from curated
              templates in one click.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Workflow categories"
            className="inline-flex flex-wrap gap-1 rounded-2xl border border-border/80 bg-muted/45 p-1.5 shadow-2xs"
          >
            {WORKFLOW_TABS.map((tab) => {
              const active = activeWorkflow === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveWorkflow(tab.id)}
                  className={cn(
                    "rounded-xl px-4 py-2 text-xs font-medium transition-[background-color,color,box-shadow] duration-200",
                    active
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          key={selectedWorkflow.id}
          className="mawlio-enter mt-8 grid items-center gap-8 rounded-3xl border border-border/80 bg-card p-6 shadow-sm sm:p-10 lg:grid-cols-2 lg:gap-10"
        >
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {selectedWorkflow.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {selectedWorkflow.description}
            </p>
            <ul className="mt-6 space-y-3">
              {selectedWorkflow.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-sm text-foreground/90"
                >
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                    <Check className="size-3" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-border/75 bg-muted/30 p-4 sm:p-5">
            <div className="mb-3.5 flex items-center justify-between border-b border-border/60 pb-3 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                {selectedWorkflow.label}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background/80 px-2 py-0.5 text-[11px]">
                <Lock className="size-3 text-primary" />
                Role-guarded
              </span>
            </div>
            <WorkflowCanvasPreview id={selectedWorkflow.id} />
          </div>
        </div>
      </div>
    </section>
  );
}
