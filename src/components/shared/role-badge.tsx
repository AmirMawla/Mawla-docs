import { Eye, MessageSquareText, Pencil, ShieldCheck } from "lucide-react";
import type { Role } from "@/domain/types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const ROLE_CONFIG: Record<
  Role,
  { label: string; className: string; icon: typeof ShieldCheck }
> = {
  OWNER: {
    label: "Owner",
    icon: ShieldCheck,
    className:
      "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300",
  },
  EDITOR: {
    label: "Editor",
    icon: Pencil,
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  COMMENTER: {
    label: "Commenter",
    icon: MessageSquareText,
    className:
      "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300",
  },
  VIEWER: {
    label: "Viewer",
    icon: Eye,
    className:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
  },
};

interface RoleBadgeProps {
  role: Role;
  className?: string;
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  const config = ROLE_CONFIG[role];
  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      className={cn("gap-1 font-medium", config.className, className)}
    >
      <Icon className="size-3" />
      {config.label}
    </Badge>
  );
}
