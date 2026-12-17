"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, FolderOpen, Home, Menu, User } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { UserMenu } from "@/features/auth";
import { cn } from "@/lib/utils";

const WORKSPACE_NAV_ITEMS = [
  { id: "home", label: "Home", href: "/", icon: Home },
  { id: "documents", label: "Documents", href: "/documents", icon: FolderOpen },
  { id: "profile", label: "Profile", href: "/profile", icon: User },
] as const;

export function AppNavbar() {
  const pathname = usePathname();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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

  const isActivePath = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/documents") {
      return pathname.startsWith("/documents") || pathname.startsWith("/workspace");
    }
    return pathname.startsWith(href);
  };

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
            "mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 rounded-2xl border px-3.5 transition-[background-color,border-color,box-shadow] duration-300 ease-out sm:px-5",
            isScrolled
              ? "border-border/85 bg-background/85 shadow-[0_12px_36px_-16px_rgba(15,23,42,0.22)] backdrop-blur-xl dark:shadow-[0_12px_36px_-16px_rgba(0,0,0,0.65)]"
              : "border-border/65 bg-background/75 shadow-2xs backdrop-blur-md"
          )}
        >
          {/* Brand -> Landing page */}
          <Link
            href="/"
            title="Go to Mawlio landing page"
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

          {/* Center Segmented Nav Matching Landing Style */}
          <nav
            aria-label="Workspace navigation"
            className="hidden items-center gap-0.5 rounded-full border border-border/70 bg-muted/45 p-1 md:flex"
          >
            {WORKSPACE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActivePath(item.href);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-200",
                    active
                      ? "bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <UserMenu />

            <div className="md:hidden">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      aria-label="Open workspace navigation"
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
                      Workspace and landing navigation
                    </SheetDescription>
                  </SheetHeader>

                  <nav
                    aria-label="Mobile workspace navigation"
                    className="flex flex-1 flex-col gap-1 p-4"
                  >
                    {WORKSPACE_NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const active = isActivePath(item.href);
                      return (
                        <Link
                          key={item.id}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          className={cn(
                            "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                            active
                              ? "bg-accent text-foreground"
                              : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                          )}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="size-4" />
                            <span>{item.label}</span>
                          </span>
                          <ArrowRight className="size-3.5 opacity-50" />
                        </Link>
                      );
                    })}
                  </nav>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
