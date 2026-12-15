import { Eye, GitPullRequest, ShieldAlert } from "lucide-react";
import type { Role } from "@/domain/types";

interface ViewerBannerProps {
  revoked?: boolean;
  role?: Role;
}

export function ViewerBanner({ revoked = false, role = "VIEWER" }: ViewerBannerProps) {
  const isCommenter = role === "COMMENTER" && !revoked;

  return (
    <div
      role="status"
      className="no-print border-b border-amber-200/80 bg-amber-50/80 px-4 py-2 text-xs text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200"
    >
      <div className="mx-auto flex max-w-5xl items-center justify-center gap-2 text-center">
        {revoked ? (
          <ShieldAlert className="size-3.5 shrink-0" />
        ) : isCommenter ? (
          <GitPullRequest className="size-3.5 shrink-0" />
        ) : (
          <Eye className="size-3.5 shrink-0" />
        )}
        <span>
          {revoked
            ? "Your edit access was revoked mid-session. You now have view-only access."
            : isCommenter
              ? "You have commenter access — you can suggest tracked edits and add comments."
              : "You have view-only access. Ask the owner for edit access."}
        </span>
      </div>
    </div>
  );
}
