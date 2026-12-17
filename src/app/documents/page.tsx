import type { Metadata } from "next";
import { DashboardView } from "@/features/dashboard";

export const metadata: Metadata = {
  title: "Documents",
};

export default function DocumentsDashboardPage() {
  return <DashboardView />;
}
