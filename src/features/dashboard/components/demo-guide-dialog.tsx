"use client";

import { useState } from "react";
import { BookOpen, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { UserDTO } from "@/domain/types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiClientError, usersApi } from "@/lib/api-client";
import { getInitials } from "@/lib/format/date";

const SEEDED_ROLES_NOTE: Record<string, string> = {
  "amir@ajaia.ai": "Owner of all 3 seeded documents",
  "sara@ajaia.ai": "Editor on Q4 AI Product Roadmap",
  "omar@ajaia.ai": "Viewer on Roadmap · Editor on Architecture",
};

const REVIEW_STEPS = [
  "Create a new document and test inline rename + autosave.",
  "Apply headings, bold/italic/underline, lists, and save a version snapshot.",
  "Import a .md file from the dashboard (and see .pdf / >2MB rejected).",
  "Open Share on a document and invite or change a teammate's role.",
  "Switch demo accounts below to observe Editor, Viewer, and 403 isolation.",
];

interface DemoGuideDialogProps {
  users: UserDTO[];
  currentUser: UserDTO | null;
  onUserSwitched: (user: UserDTO) => Promise<void> | void;
}

export function DemoGuideDialog({
  users,
  currentUser,
  onUserSwitched,
}: DemoGuideDialogProps) {
  const [open, setOpen] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  async function handleQuickSwitch(user: UserDTO) {
    if (switchingId || user.id === currentUser?.id) return;
    setSwitchingId(user.id);
    try {
      const { currentUser: nextUser } = await usersApi.switchSession(user.id);
      toast.success(`Switched to ${nextUser.name}`);
      await onUserSwitched(nextUser);
      setOpen(false);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to switch user"
      );
    } finally {
      setSwitchingId(null);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <BookOpen className="size-4" />
        Demo guide
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Reviewer Demo Guide</DialogTitle>
            <DialogDescription>
              Switch between seeded demo accounts and follow the suggested path
              to verify RBAC and collaboration features.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Seeded Team Accounts
              </h3>
              <div className="space-y-1.5">
                {users.map((user) => {
                  const isCurrent = user.id === currentUser?.id;
                  const isBusy = switchingId === user.id;
                  return (
                    <div
                      key={user.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-muted/25 px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar size="sm">
                          <AvatarFallback
                            style={{ backgroundColor: user.avatarColor }}
                            className="text-[10px] font-semibold text-white"
                          >
                            {getInitials(user.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {user.name}{" "}
                            <span className="font-normal text-muted-foreground">
                              ({user.email})
                            </span>
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {SEEDED_ROLES_NOTE[user.email] ?? "Team member"}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="xs"
                        variant={isCurrent ? "secondary" : "outline"}
                        disabled={isCurrent || Boolean(switchingId)}
                        onClick={() => void handleQuickSwitch(user)}
                        className="shrink-0 gap-1"
                      >
                        {isBusy ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : isCurrent ? (
                          <Check className="size-3 text-primary" />
                        ) : null}
                        {isCurrent ? "Active" : "Switch to"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Suggested 5-Step Walkthrough
              </h3>
              <ol className="list-inside list-decimal space-y-1 text-xs leading-relaxed text-muted-foreground">
                {REVIEW_STEPS.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
