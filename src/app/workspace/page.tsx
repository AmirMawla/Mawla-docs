import type { Metadata } from "next";
import { DashboardView } from "@/features/dashboard";

export const metadata: Metadata = {
  title: "Workspace",
};

export default function WorkspacePage() {
  return <DashboardView />;
}
