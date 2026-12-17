"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileDown,
  FileSpreadsheet,
  GitPullRequest,
  Layers,
  MessageSquareText,
  Radio,
  Sparkles,
} from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LandingNavbar } from "@/features/landing/components/landing-navbar";
import { LiveEditorPreview } from "@/features/landing/components/live-editor-preview";
import { Reveal } from "@/features/landing/components/motion-reveal";
import { WorkflowShowcase } from "@/features/landing/components/workflow-showcase";
import { cn } from "@/lib/utils";

const HERO_PILLARS = [
  { label: "Sub-50ms CRDT", detail: "WS + HTTP delta sync" },
  { label: "4-Role RBAC", detail: "Owner to Viewer access" },
  { label: "True Geometry", detail: "Letter · A4 · Legal" },
  { label: "Full Portability", detail: "DOCX · PDF · HTML · MD" },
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
  const { data: session } = useSession();
  const isSignedIn = Boolean(session?.user);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground">
      <LandingNavbar />

      <main>
        {/* Hero + Live Interactive Editor */}
        <section id="studio" className="relative scroll-mt-24 pt-10 pb-16 sm:pt-14 sm:pb-24">
          {/* Atmospheric Architectural Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-20 h-[560px] overflow-hidden"
          >
            <div className="mawlio-arch-grid absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,black_25%,transparent_100%)]" />
            <div className="absolute top-0 left-1/2 h-[360px] w-[780px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--primary)_18%,transparent)_0%,transparent_70%)]" />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mawlio-enter mawlio-enter-1 inline-flex">
                <Badge
                  variant="secondary"
                  className="mb-5 gap-2 rounded-full border border-primary/25 bg-primary/8 px-3.5 py-1 text-xs font-medium text-primary shadow-2xs"
                >
                  <span className="size-1.5 animate-pulse rounded-full bg-primary" />
                  Real-time CRDT workspace with multi-page layout
                </Badge>
              </div>

              <h1 className="mawlio-enter mawlio-enter-2 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
                Collaborative documents built for teams that ship clearly.
              </h1>

              <p className="mawlio-enter mawlio-enter-3 mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Mawlio unites conflict-free real-time editing, print-accurate
                pagination, tracked suggesting mode, anchored comments, and
                built-in AI drafting inside one fast studio.
              </p>

              <div className="mawlio-enter mawlio-enter-4 mt-8 flex flex-wrap items-center justify-center gap-3">
                {isSignedIn ? (
                  <Button
                    size="lg"
                    render={<Link href="/documents" />}
                    className="group h-11 gap-2 rounded-xl px-6 text-sm font-semibold shadow-sm transition-transform duration-200 active:scale-[0.98]"
                  >
                    <span>Open your documents</span>
                    <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Button>
                ) : (
                  <>
                    <Button
                      size="lg"
                      render={<Link href="/register" />}
                      className="group h-11 gap-2 rounded-xl px-6 text-sm font-semibold shadow-sm transition-transform duration-200 active:scale-[0.98]"
                    >
                      <span>Create free workspace</span>
                      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      render={<Link href="/login" />}
                      className="h-11 rounded-xl bg-background/80 px-6 text-sm font-medium backdrop-blur-xs"
                    >
                      Sign in to workspace
                    </Button>
                  </>
                )}
              </div>

              <div className="mawlio-enter mawlio-enter-4 mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {HERO_PILLARS.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-border/75 bg-card/75 px-3 py-2.5 text-left backdrop-blur-xs"
                  >
                    <p className="text-xs font-semibold text-foreground">
                      {item.label}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mawlio-enter mawlio-enter-5 mt-10 sm:mt-12">
              <LiveEditorPreview />
            </div>
          </div>
        </section>

        {/* Capabilities Bento Showcase */}
        <section
          id="capabilities"
          className="scroll-mt-24 border-t border-border/70 bg-muted/25 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal>
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                  Studio Architecture
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                  Every workflow you rely on in Google Docs, engineered deeper.
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Clean architecture from Yjs CRDT storage up to print-ready pages
                  and keyboard-first commands.
                </p>
              </div>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-6">
              <Reveal delayMs={40} className="md:col-span-4">
                <div className="group flex h-full flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-2xs transition-[border-color,transform] duration-250 hover:-translate-y-0.5 hover:border-primary/40">
                  <div>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary transition-transform duration-250 group-hover:scale-105">
                        <Radio className="size-5" />
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                        <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                        WS + HTTP Failover
                      </span>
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

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border/60 pt-4 text-[11px] text-muted-foreground">
                    <span className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 font-mono text-foreground">
                      Y.Doc CRDT
                    </span>
                    <span className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5">
                      Follow collaborator viewport
                    </span>
                    <span className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5">
                      Live carets &amp; presence
                    </span>
                  </div>
                </div>
              </Reveal>

              <Reveal delayMs={90} className="md:col-span-2">
                <div className="group flex h-full flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-2xs transition-[border-color,transform] duration-250 hover:-translate-y-0.5 hover:border-primary/40">
                  <div>
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary transition-transform duration-250 group-hover:scale-105">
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
                  <div className="mt-5 flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                    {["Letter", "A4", "Legal"].map((size) => (
                      <span
                        key={size}
                        className="rounded border border-border/80 bg-muted/50 px-2 py-0.5 text-foreground"
                      >
                        {size}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>

              <Reveal delayMs={120} className="md:col-span-2">
                <div className="group flex h-full flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-2xs transition-[border-color,transform] duration-250 hover:-translate-y-0.5 hover:border-primary/40">
                  <div>
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary transition-transform duration-250 group-hover:scale-105">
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
                  <div className="mt-5 flex items-center gap-1.5 text-[11px]">
                    <span className="rounded bg-rose-500/12 px-1.5 py-0.5 text-rose-700 line-through dark:text-rose-300">
                      old draft
                    </span>
                    <span className="rounded border-b-2 border-teal-500 bg-teal-500/12 px-1.5 py-0.5 font-medium text-teal-800 dark:text-teal-200">
                      approved edit
                    </span>
                  </div>
                </div>
              </Reveal>

              <Reveal delayMs={160} className="md:col-span-2">
                <div className="group flex h-full flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-2xs transition-[border-color,transform] duration-250 hover:-translate-y-0.5 hover:border-primary/40">
                  <div>
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary transition-transform duration-250 group-hover:scale-105">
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
                  <div className="mt-5 rounded-lg border border-amber-500/25 bg-amber-500/8 px-2.5 py-1.5 text-[11px] text-foreground/85">
                    <span className="font-semibold text-primary">@amir</span>{" "}
                    ready for sign-off?
                  </div>
                </div>
              </Reveal>

              <Reveal delayMs={200} className="md:col-span-2">
                <div className="group flex h-full flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-2xs transition-[border-color,transform] duration-250 hover:-translate-y-0.5 hover:border-primary/40">
                  <div>
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary transition-transform duration-250 group-hover:scale-105">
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
                  <div className="mt-5 flex items-center gap-1.5 font-mono text-[10px]">
                    <span className="rounded border border-primary/30 bg-primary/10 px-2 py-0.5 text-primary">
                      /draft
                    </span>
                    <span className="rounded border border-border bg-muted/50 px-2 py-0.5 text-muted-foreground">
                      /table
                    </span>
                    <span className="rounded border border-border bg-muted/50 px-2 py-0.5 text-muted-foreground">
                      /math
                    </span>
                  </div>
                </div>
              </Reveal>

              <Reveal delayMs={240} className="md:col-span-3">
                <div className="group flex h-full flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-2xs transition-[border-color,transform] duration-250 hover:-translate-y-0.5 hover:border-primary/40">
                  <div>
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary transition-transform duration-250 group-hover:scale-105">
                      <FileDown className="size-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-foreground">
                      Round-Trip DOCX, PDF, HTML &amp; Markdown
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      Import Word archives, HTML files, or Markdown seamlessly and
                      export publication-ready .docx, .pdf, .html, or .md files.
                    </p>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-1.5 font-mono text-[10px]">
                    {[".docx", ".pdf", ".html", ".md"].map((ext) => (
                      <span
                        key={ext}
                        className="rounded-md border border-border/80 bg-muted/50 px-2 py-0.5 font-semibold text-foreground"
                      >
                        {ext}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>

              <Reveal delayMs={280} className="md:col-span-3">
                <div className="group flex h-full flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-2xs transition-[border-color,transform] duration-250 hover:-translate-y-0.5 hover:border-primary/40">
                  <div>
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary transition-transform duration-250 group-hover:scale-105">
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
                  <div className="mt-5 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                    {["Folders", "Starred", "Tags", "Templates", "Trash"].map(
                      (tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5"
                        >
                          {tag}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Interactive Workflow Switcher */}
        <Reveal>
          <WorkflowShowcase />
        </Reveal>

        {/* Editions / Plans */}
        <section
          id="editions"
          className="scroll-mt-24 border-t border-border/70 bg-muted/25 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <Reveal>
              <div className="text-center">
                <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                  Flexible Deployment
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                  Start immediately, scale when your team grows
                </h2>
                <p className="mt-2.5 text-sm text-muted-foreground sm:text-base">
                  Full collaborative editing available in your personal workspace
                  today.
                </p>
              </div>
            </Reveal>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <Reveal delayMs={60}>
                <div className="flex h-full flex-col justify-between rounded-3xl border border-border/80 bg-card p-6 shadow-2xs transition-[border-color,transform] duration-250 hover:-translate-y-0.5 hover:border-border sm:p-8">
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
                        <li key={line} className="flex items-center gap-2.5">
                          <Check className="size-4 shrink-0 text-primary" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Button
                    variant="outline"
                    render={<Link href="/register" />}
                    className="mt-8 h-10 w-full rounded-xl"
                  >
                    Get started free
                  </Button>
                </div>
              </Reveal>

              <Reveal delayMs={130}>
                <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border-2 border-primary/50 bg-card p-6 shadow-md transition-[border-color,transform] duration-250 hover:-translate-y-0.5 hover:border-primary/75 sm:p-8">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-20 -right-20 size-48 rounded-full bg-primary/10"
                  />
                  <div className="relative">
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
                        <li key={line} className="flex items-center gap-2.5">
                          <Check className="size-4 shrink-0 text-primary" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Button
                    render={<Link href="/register" />}
                    className="group relative mt-8 h-10 w-full gap-1.5 rounded-xl"
                  >
                    <span>Launch Team Workspace</span>
                    <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Button>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* FAQ Accordion with Smooth Grid Transition */}
        <section id="faq" className="scroll-mt-24 py-16 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <Reveal>
              <div className="text-center sm:text-left">
                <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                  Answers
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Frequently asked questions
                </h2>
              </div>
            </Reveal>

            <Reveal delayMs={80}>
              <div className="mt-8 divide-y divide-border/80 rounded-3xl border border-border/80 bg-card shadow-2xs">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className="px-5 py-4 sm:px-7 sm:py-5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-foreground transition-colors hover:text-primary sm:text-base"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={cn(
                            "size-4 shrink-0 text-muted-foreground transition-transform duration-250 ease-out",
                            isOpen && "rotate-180 text-primary"
                          )}
                        />
                      </button>
                      <div
                        className={cn(
                          "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                          isOpen
                            ? "grid-rows-[1fr] opacity-100"
                            : "grid-rows-[0fr] opacity-0"
                        )}
                      >
                        <div className="overflow-hidden">
                          <p className="pt-2.5 text-sm leading-relaxed text-muted-foreground">
                            {item.a}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Closing Studio CTA */}
        <section className="border-t border-border/70 bg-muted/20 py-14 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <Reveal>
              <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-card px-6 py-10 text-center shadow-sm sm:px-12 sm:py-14">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,color-mix(in_oklch,var(--primary)_14%,transparent)_0%,transparent_65%)]"
                />
                <div className="relative mx-auto max-w-xl">
                  <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                    Ready to write with clarity and real-time speed?
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                    Open your Mawlio workspace in seconds—start from curated
                    RFC, spec, or meeting templates or import existing DOCX and
                    Markdown files.
                  </p>
                  <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                    <Button
                      size="lg"
                      render={<Link href="/register" />}
                      className="group h-11 gap-2 rounded-xl px-6 text-sm font-semibold"
                    >
                      <span>Create free workspace</span>
                      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      render={<Link href="/login" />}
                      className="h-11 rounded-xl px-6 text-sm font-medium"
                    >
                      Sign in
                    </Button>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/80 bg-background py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Mawlio
            </span>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            Mawlio Collaborative Document Studio · Crafted by Amir Abdelmawla
          </p>
          <div className="flex items-center gap-5 text-xs font-medium text-muted-foreground">
            <Link href="/login" className="transition-colors hover:text-foreground">
              Sign in
            </Link>
            <Link
              href="/register"
              className="transition-colors hover:text-foreground"
            >
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
