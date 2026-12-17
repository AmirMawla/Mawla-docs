"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="flex max-w-md flex-col items-center rounded-xl border border-destructive/30 bg-card px-6 py-10 text-center shadow-xs">
        <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="size-5" />
        </div>
        <h1 className="text-lg font-semibold text-foreground">
          Something went wrong
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          An unexpected error occurred while loading this page.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Button onClick={reset}>Retry</Button>
          <Button variant="outline" render={<Link href="/documents" />}>
            Back to dashboard
          </Button>
        </div>
      </div>
    </main>
  );
}
