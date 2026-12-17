import type { Metadata } from "next";
import { LandingPage } from "@/features/landing";

export const metadata: Metadata = {
  title: "Mawlio — Collaborative Document Studio",
  description:
    "Write, review, and collaborate in real time with multi-page layout, suggesting mode, anchored comments, and built-in AI assistance.",
};

export default function HomePage() {
  return <LandingPage />;
}
