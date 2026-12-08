import type { Metadata } from "next";
import { ProfileView } from "@/features/profile";

export const metadata: Metadata = {
  title: "Profile Settings",
};

export default function ProfilePage() {
  return <ProfileView />;
}

