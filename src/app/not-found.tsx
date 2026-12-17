import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="flex max-w-md flex-col items-center rounded-xl border border-border bg-card px-6 py-10 text-center shadow-xs">
        <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <FileQuestion className="size-5" />
        </div>
        <h1 className="text-lg font-semibold text-foreground">Page not found</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <Button render={<Link href="/documents" />} className="mt-6">
          Back to dashboard
        </Button>
      </div>
    </main>
  );
}
