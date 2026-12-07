"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import type { PresenceDTO, Role, ShareDTO, UserDTO } from "@/domain/types";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { RoleBadge } from "@/components/shared/role-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { UserSwitcher } from "@/features/dashboard";
import { EditorHeaderActions } from "@/features/editor/components/editor-header-actions";
import { SaveStatusIndicator } from "@/features/editor/components/save-status-indicator";
import type { SaveStatus } from "@/features/editor/hooks/use-document-autosave";
import { validateDocumentTitle } from "@/features/editor/utils/editor-helpers";

const OWNER_ROLE: Role = "OWNER";

interface EditorHeaderProps {
  documentId: string;
  title: string;
  owner: UserDTO;
  shares: ShareDTO[];
  role: Role;
  canEdit: boolean;
  saveStatus: SaveStatus;
  users: UserDTO[];
  currentUser: UserDTO | null;
  isLoadingUsers: boolean;
  collaborators: PresenceDTO[];
  openCommentsCount: number;
  isCommentsOpen: boolean;
  onToggleComments: () => void;
  onOpenHistory: () => void;
  getHtml: () => string;
  onUserSwitched: (user: UserDTO) => Promise<void>;
  onSharesChanged: (shares: ShareDTO[]) => void;
  onSaveTitle: (title: string) => Promise<boolean>;
  onManualSave: () => Promise<void>;
  onRetrySave: () => Promise<void>;
}

export function EditorHeader({
  documentId,
  title,
  owner,
  shares,
  role,
  canEdit,
  saveStatus,
  users,
  currentUser,
  isLoadingUsers,
  collaborators,
  openCommentsCount,
  isCommentsOpen,
  onToggleComments,
  onOpenHistory,
  getHtml,
  onUserSwitched,
  onSharesChanged,
  onSaveTitle,
  onManualSave,
  onRetrySave,
}: EditorHeaderProps) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftTitle(title);
    setIsEditingTitle(false);
  }, [title]);

  useEffect(() => {
    if (isEditingTitle) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [isEditingTitle]);

  async function commitTitle() {
    if (!isEditingTitle) return;
    setIsEditingTitle(false);

    const validation = validateDocumentTitle(draftTitle);
    if (!validation.valid) {
      setDraftTitle(title);
      toast.error(validation.error);
      return;
    }

    if (validation.title === title) {
      setDraftTitle(title);
      return;
    }

    const ok = await onSaveTitle(validation.title);
    if (!ok) {
      setDraftTitle(title);
    }
  }

  const ownerFirstName = owner.name.split(" ")[0];
  const attribution =
    role === OWNER_ROLE
      ? `Owned by ${ownerFirstName}`
      : `Shared by ${ownerFirstName}`;

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  render={<Link href="/" />}
                  aria-label="Back to dashboard"
                  className="size-10 shrink-0 text-muted-foreground hover:text-foreground sm:size-7"
                />
              }
            >
              <ArrowLeft className="size-4" />
            </TooltipTrigger>
            <TooltipContent>Back to dashboard</TooltipContent>
          </Tooltip>

          <div className="min-w-0 flex-1">
            {canEdit && isEditingTitle ? (
              <Input
                ref={titleInputRef}
                value={draftTitle}
                maxLength={120}
                aria-label="Edit document title"
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={() => void commitTitle()}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void commitTitle();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    setDraftTitle(title);
                    setIsEditingTitle(false);
                  }
                }}
                className="h-7 max-w-xs px-2 text-sm font-semibold"
              />
            ) : canEdit ? (
              <button
                type="button"
                onClick={() => setIsEditingTitle(true)}
                title="Click to rename document"
                className="max-w-full truncate rounded px-1.5 py-0.5 text-left text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-ring"
              >
                {title}
              </button>
            ) : (
              <span className="block max-w-full truncate px-1.5 py-0.5 text-sm font-semibold text-foreground">
                {title}
              </span>
            )}

            <div className="flex items-center gap-2 px-1.5 text-[11px] text-muted-foreground">
              <RoleBadge role={role} className="h-4 px-1.5 text-[10px]" />
              <span className="hidden truncate sm:inline">{attribution}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {canEdit && (
            <>
              <SaveStatusIndicator
                status={saveStatus}
                onRetry={() => void onRetrySave()}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={saveStatus === "saving"}
                onClick={() => void onManualSave()}
                className="h-8 gap-1.5 px-2.5 text-xs"
              >
                {saveStatus === "saving" ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Save className="size-3.5" />
                )}
                <span className="hidden sm:inline">Save</span>
              </Button>
            </>
          )}

          <EditorHeaderActions
            documentId={documentId}
            documentTitle={title}
            effectiveRole={role}
            owner={owner}
            shares={shares}
            users={users}
            currentUserId={currentUser?.id ?? null}
            collaborators={collaborators}
            openCommentsCount={openCommentsCount}
            isCommentsOpen={isCommentsOpen}
            onToggleComments={onToggleComments}
            onOpenHistory={onOpenHistory}
            getHtml={getHtml}
            onSharesChanged={onSharesChanged}
          />
          <ThemeToggle />
          <UserSwitcher
            users={users}
            currentUser={currentUser}
            isLoading={isLoadingUsers}
            onUserSwitched={onUserSwitched}
          />
        </div>
      </div>
    </header>
  );
}
