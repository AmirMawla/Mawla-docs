"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, LayoutGrid, Menu } from "lucide-react";
import { useSession } from "next-auth/react";
import { BrandMark } from "@/components/brand/brand-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { UserMenu } from "@/features/auth";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { id: "studio", label: "Live Studio", href: "#studio" },
  { id: "capabilities", label: "Capabilities", href: "#capabilities" },
  { id: "workflows", label: "Workflows", href: "#workflows" },
  { id: "editions", label: "Editions", href: "#editions" },
  { id: "faq", label: "FAQ", href: "#faq" },
] as const;

export function LandingNavbar() {
  const { data: session } = useSession();
  const isSignedIn = Boolean(session?.user);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("studio");
  const [mobileOpen, setMobileOpen] = useState(false);

  // Detect scroll state without attaching frame-by-frame scroll handlers
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsScrolled(!entry.isIntersecting);
      },
      { threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  // Scroll-spy for section highlights
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const sectionEls = NAV_LINKS.map((item) =>
      document.getElementById(item.id)
    ).filter((el): el is HTMLElement => Boolean(el));

    if (sectionEls.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.4, 0.7] }
    );

    for (const el of sectionEls) {
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-4 w-full"
      />
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
        <div
          className={cn(
            "mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 rounded-2xl border px-3.5 transition-[background-color,border-color,box-shadow,transform] duration-300 ease-out sm:px-5",
            isScrolled
              ? "border-border/85 bg-background/85 shadow-[0_12px_36px_-16px_rgba(15,23,42,0.22)] backdrop-blur-xl dark:shadow-[0_12px_36px_-16px_rgba(0,0,0,0.65)]"
              : "border-border/55 bg-background/70 shadow-2xs backdrop-blur-md"
          )}
        >
          {/* Brand */}
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2.5 rounded-xl py-1 pr-2 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <BrandMark
              size="md"
              className="transition-transform duration-300 ease-out group-hover:scale-105"
            />
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-semibold tracking-tight text-foreground">
                Mawlio
              </span>
              <span className="hidden rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary sm:inline-flex">
                Studio
              </span>
            </div>
          </Link>

          {/* Center Navigation Pill */}
          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-0.5 rounded-full border border-border/70 bg-muted/45 p-1 lg:flex"
          >
            {NAV_LINKS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => setActiveSection(item.id)}
                  className={cn(
                    "relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-200",
                    isActive
                      ? "bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle />

            {isSignedIn ? (
              <>
                <Button
                  size="sm"
                  render={<Link href="/documents" />}
                  className="group h-9 gap-1.5 rounded-xl px-3.5 text-xs font-semibold shadow-sm transition-transform duration-200 active:scale-[0.98] sm:px-4"
                >
                  <LayoutGrid className="size-3.5" />
                  <span>Dashboard</span>
                  <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Button>
                <UserMenu />
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  render={<Link href="/login" />}
                  className="hidden h-9 rounded-xl px-3.5 text-xs font-medium text-muted-foreground hover:text-foreground sm:inline-flex"
                >
                  Sign in
                </Button>

                <Button
                  size="sm"
                  render={<Link href="/register" />}
                  className="group h-9 gap-1.5 rounded-xl px-3.5 text-xs font-semibold shadow-sm transition-transform duration-200 active:scale-[0.98] sm:px-4"
                >
                  <span>Start writing</span>
                  <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Button>
              </>
            )}

            {/* Mobile Menu Drawer */}
            <div className="lg:hidden">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      aria-label="Open navigation menu"
                      className="size-9 rounded-xl"
                    />
                  }
                >
                  <Menu className="size-4" />
                </SheetTrigger>
                <SheetContent side="right" className="flex flex-col gap-0 p-0">
                  <SheetHeader className="border-b border-border/80 px-5 py-4 pr-12">
                    <SheetTitle className="flex items-center gap-2.5 text-sm">
                      <BrandMark size="sm" />
                      <span>Mawlio Studio</span>
                    </SheetTitle>
                    <SheetDescription className="sr-only">
                      Landing page navigation and workspace access
                    </SheetDescription>
                  </SheetHeader>

                  <nav
                    aria-label="Mobile landing navigation"
                    className="flex flex-1 flex-col gap-1 p-4"
                  >
                    {NAV_LINKS.map((item) => (
                      <a
                        key={item.id}
                        href={item.href}
                        onClick={() => {
                          setActiveSection(item.id);
                          setMobileOpen(false);
                        }}
                        className={cn(
                          "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                          activeSection === item.id
                            ? "bg-accent text-foreground"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        )}
                      >
                        <span>{item.label}</span>
                        <ArrowRight className="size-3.5 opacity-50" />
                      </a>
                    ))}
                  </nav>

                  <div className="space-y-2 border-t border-border/80 p-4">
                    {isSignedIn ? (
                      <Button
                        render={<Link href="/documents" />}
                        onClick={() => setMobileOpen(false)}
                        className="h-10 w-full gap-2 rounded-xl"
                      >
                        <LayoutGrid className="size-4" />
                        Open Dashboard
                      </Button>
                    ) : (
                      <>
                        <Button
                          variant="outline"
                          render={<Link href="/login" />}
                          onClick={() => setMobileOpen(false)}
                          className="h-10 w-full rounded-xl"
                        >
                          Sign in to workspace
                        </Button>
                        <Button
                          render={<Link href="/register" />}
                          onClick={() => setMobileOpen(false)}
                          className="h-10 w-full rounded-xl"
                        >
                          Create free workspace
                        </Button>
                      </>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
