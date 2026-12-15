import type { Metadata } from "next";
import { auth } from "@/auth";
import { DashboardView } from "@/features/dashboard";
import { LandingPage } from "@/features/landing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mawlio — Collaborative Document Studio",
  description:
    "Write, review, and collaborate in real time with multi-page layout, suggesting mode, anchored comments, and built-in AI assistance.",
};

export default async function HomePage() {
  const session = await auth();
  if (session?.user) {
    return <DashboardView />;
  }
  return <LandingPage />;
}
