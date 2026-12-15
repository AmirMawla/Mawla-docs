"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  FileDown,
  FileSpreadsheet,
  GitPullRequest,
  Layers,
  Lock,
  MessageSquareText,
  Radio,
  Sparkles,
} from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LiveEditorPreview } from "@/features/landing/components/live-editor-preview";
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

const FAQ_ITEMS = [
  {
    q: "How does real-time sync work on both local servers and serverless platforms?",
    a: "Mawlio pairs Yjs CRDT conflict-free state synchronization with a dual transport layer: binary WebSockets when a persistent server is available and incremental delta-compressed HTTP sync backed by PostgreSQL on serverless deployments like Vercel.",
  },
  {
    q: "How is Suggesting mode protected for external reviewers?",
    a: "Users granted the Commenter role can inspect documents, anchor inline comments with @mentions, and propose tracked insertions or deletions in Suggesting mode without directly overwriting canonical content.",
  },
  {
    q: "Can I bring existing Word or Markdown documents into Mawlio?",
    a: "Yes. Import .docx, .html, .md, and .txt files directly from your Workspace dashboard—server-side sanitization converts them into clean Tiptap documents ready for real-time editing.",
  },
  {
    q: "Does Mawlio AI require external API keys to work?",
    a: "Mawlio ships with a zero-config built-in writing transformer for grammar cleanup, concise rewrites, outlines, and structured tables out of the box, and seamlessly upgrades to OpenAI or Gemini when keys are configured.",
  },
] as const;

export function LandingPage() {
  const [activeWorkflow, setActiveWorkflow] = useState<string>("engineering");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const selectedWorkflow =
    WORKFLOW_TABS.find((w) => w.id === activeWorkflow) ?? WORKFLOW_TABS[0];

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Public Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-border/75 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link href="/" className="focus-visible:outline-none">
              <BrandMark />
            </Link>
            <nav
              aria-label="Landing navigation"
              className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex"
            >
              <a
                href="#capabilities"
                className="transition-colors hover:text-foreground"
              >
                Capabilities
              </a>
              <a
                href="#workflows"
                className="transition-colors hover:text-foreground"
              >
                Workflows
              </a>
              <a
                href="#editions"
                className="transition-colors hover:text-foreground"
              >
                Editions
              </a>
              <a
                href="#faq"
                className="transition-colors hover:text-foreground"
              >
                FAQ
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              render={<Link href="/login" />}
              className="h-9 px-3 text-xs font-medium sm:text-sm"
            >
              Sign in
            </Button>
            <Button
              size="sm"
              render={<Link href="/register" />}
              className="h-9 px-4 text-xs font-medium shadow-xs sm:text-sm"
            >
              Start writing
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero + Live Interactive Editor */}
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-24">
          <div className="max-w-3xl">
            <Badge
              variant="secondary"
              className="mb-4 gap-1.5 border border-primary/20 bg-primary/8 px-3 py-1 text-xs font-medium text-primary"
            >
              <Radio className="size-3.5" />
              Real-time CRDT workspace with multi-page layout
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl lg:leading-[1.08]">
              Collaborative documents built for teams that ship clearly.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Mawlio unites conflict-free real-time editing, print-accurate
              pagination, tracked suggesting mode, anchored comments, and built-in
              AI drafting inside one fast studio.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                render={<Link href="/register" />}
                className="h-11 px-6 text-sm font-medium shadow-sm"
              >
                Create free workspace
              </Button>
              <Button
                size="lg"
                variant="outline"
                render={<Link href="/login" />}
                className="h-11 px-6 text-sm font-medium"
              >
                Sign in to workspace
              </Button>
            </div>
          </div>

          <div className="mt-10 sm:mt-12">
            <LiveEditorPreview />
          </div>
        </section>

        {/* Capabilities Bento Showcase */}
        <section
          id="capabilities"
          className="border-t border-border/70 bg-muted/25 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Every workflow you rely on in Google Docs, engineered deeper.
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Clean architecture from Yjs CRDT storage up to print-ready pages
                and keyboard-first commands.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-6">
              <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-2xs md:col-span-4">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <Radio className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-foreground">
                  Dual-Engine Real-Time Collaboration
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  Sub-50ms WebSocket CRDT synchronization paired with automatic
                  serverless HTTP delta sync—so teammates edit together with live
                  carets and viewport following anywhere you deploy.
                </p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-2xs md:col-span-2">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <Layers className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-foreground">
                  True Page Geometry
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  US Letter, A4, or Legal pages in Portrait or Landscape with
                  custom margins and running page numbers.
                </p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-2xs md:col-span-2">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <GitPullRequest className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-foreground">
                  Track Changes &amp; RBAC
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Switch between Editing, Suggesting, and Viewing modes with
                  Owner, Editor, Commenter, and Viewer controls.
                </p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-2xs md:col-span-2">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <MessageSquareText className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-foreground">
                  Anchored Threads &amp; @Mentions
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Highlight any sentence to anchor threaded conversations,
                  mention teammates, and jump straight from sidebar to range.
                </p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-2xs md:col-span-2">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <Sparkles className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-foreground">
                  Slash Palette &amp; AI Diffs
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Type <code className="rounded bg-muted px-1">/</code> for
                  tables, callouts, KaTeX math, or AI drafting with side-by-side
                  diff previews before replacing text.
                </p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-2xs md:col-span-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <FileDown className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-foreground">
                  Round-Trip DOCX, PDF, HTML &amp; Markdown
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Import Word archives, HTML files, or Markdown seamlessly and
                  export publication-ready `.docx`, `.pdf`, `.html`, or `.md`.
                </p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-2xs md:col-span-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <FileSpreadsheet className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-foreground">
                  Structured Drive Workspace
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Organize documents across folders, starred favorites, custom
                  tags, curated starter templates, and soft-delete Trash recovery.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Workflow Switcher */}
        <section id="workflows" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Built for real engineering and product teams
                </h2>
                <p className="mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">
                  Choose the workflow your team writes most and start from
                  curated templates in one click.
                </p>
              </div>

              <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-border/80 bg-muted/50 p-1">
                {WORKFLOW_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveWorkflow(tab.id)}
                    className={cn(
                      "rounded-lg px-3.5 py-2 text-xs font-medium transition-colors",
                      activeWorkflow === tab.id
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 grid items-center gap-8 rounded-2xl border border-border/80 bg-card p-6 sm:p-10 lg:grid-cols-2">
              <div>
                <h3 className="text-xl font-semibold text-foreground sm:text-2xl">
                  {selectedWorkflow.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {selectedWorkflow.description}
                </p>
                <ul className="mt-6 space-y-3">
                  {selectedWorkflow.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-foreground/90"
                    >
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                        <Check className="size-3" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-border/75 bg-muted/35 p-5">
                <div className="flex items-center justify-between border-b border-border/60 pb-3 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">
                    Template · {selectedWorkflow.label}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Lock className="size-3" />
                    Role-guarded
                  </span>
                </div>
                <div className="mt-4 space-y-2.5 text-xs text-muted-foreground">
                  <div className="h-4 w-2/3 rounded bg-foreground/12" />
                  <div className="h-3 w-full rounded bg-foreground/8" />
                  <div className="h-3 w-5/6 rounded bg-foreground/8" />
                  <div className="mt-4 grid grid-cols-3 gap-2 pt-2">
                    <div className="h-12 rounded-lg border border-border/70 bg-background/80" />
                    <div className="h-12 rounded-lg border border-border/70 bg-background/80" />
                    <div className="h-12 rounded-lg border border-border/70 bg-background/80" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Editions / Plans */}
        <section
          id="editions"
          className="border-t border-border/70 bg-muted/25 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Start immediately, scale when your team grows
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Full collaborative editing available in your personal workspace
                today.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 sm:p-8">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    Workspace Edition
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Everything you need for personal docs and small squads.
                  </p>
                  <p className="mt-5 text-3xl font-semibold text-foreground">
                    $0{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      / forever
                    </span>
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm text-foreground/90">
                    {[
                      "Unlimited documents, folders & templates",
                      "Real-time WebSocket & serverless CRDT sync",
                      "DOCX, PDF, HTML, and Markdown import/export",
                      "Inline comments, @mentions, and Suggesting mode",
                    ].map((line) => (
                      <li key={line} className="flex items-center gap-2">
                        <Check className="size-4 shrink-0 text-primary" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Button
                  variant="outline"
                  render={<Link href="/register" />}
                  className="mt-8 w-full"
                >
                  Get started free
                </Button>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border-2 border-primary/50 bg-card p-6 shadow-md sm:p-8">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-foreground">
                      Team Studio
                    </h3>
                    <Badge className="bg-primary text-primary-foreground">
                      Full Collaboration
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Built for cross-functional engineering &amp; product orgs.
                  </p>
                  <p className="mt-5 text-3xl font-semibold text-foreground">
                    Custom{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      / self-host or cloud
                    </span>
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm text-foreground/90">
                    {[
                      "Dedicated WebSocket cluster & PostgreSQL persistence",
                      "Granular share links & ownership transfer controls",
                      "Custom LLM keys (OpenAI / Gemini) for Mawlio AI",
                      "Full version snapshots, restore & audit trails",
                    ].map((line) => (
                      <li key={line} className="flex items-center gap-2">
                        <Check className="size-4 shrink-0 text-primary" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Button
                  render={<Link href="/register" />}
                  className="mt-8 w-full"
                >
                  Launch Team Workspace
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section id="faq" className="py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Frequently asked questions
            </h2>
            <div className="mt-8 divide-y divide-border/80 rounded-2xl border border-border/80 bg-card">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="px-5 py-4 sm:px-6">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-foreground sm:text-base"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={cn(
                          "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/80 bg-muted/20 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <BrandMark />
          <p className="text-xs text-muted-foreground">
            Mawlio Collaborative Document Studio · Crafted by Amir Abdelmawla
          </p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
