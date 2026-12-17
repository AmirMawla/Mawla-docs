"use client";

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import Link from "next/link";
import { ChevronLeft, Loader2, Pencil, Save } from "lucide-react";
import { toast } from "sonner";
import type {
  DocumentDetailDTO,
  LinkAccess,
  PresenceDTO,
  Role,
  ShareDTO,
  ShareRole,
  UserDTO,
} from "@/domain/types";
import type { EditorMode } from "@/lib/tiptap/suggestion-extension";
import type { LivePresenceCollaborator } from "@/features/collaboration";
import { BrandMark } from "@/components/brand/brand-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { RoleBadge } from "@/components/shared/role-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { UserMenu } from "@/features/auth";
import { EditorHeaderActions } from "@/features/editor/components/editor-header-actions";
import { SaveStatusIndicator } from "@/features/editor/components/save-status-indicator";
import type { SaveStatus } from "@/features/editor/hooks/use-document-autosave";
import { validateDocumentTitle } from "@/features/editor/utils/editor-helpers";

const OWNER_ROLE: Role = "OWNER";

interface EditorHeaderProps {
  editor: Editor | null;
  documentId: string;
  title: string;
  owner: UserDTO;
  shares: ShareDTO[];
  linkAccess?: LinkAccess;
  linkRole?: ShareRole;
  role: Role;
  canEdit: boolean;
  editorMode: EditorMode;
  onEditorModeChange: (mode: EditorMode) => void;
  saveStatus: SaveStatus;
  currentUserId: string | null;
  collaborators: (PresenceDTO | LivePresenceCollaborator)[];
  followingUserId?: string | null;
  onFollowUser?: (userId: string | null) => void;
  openCommentsCount: number;
  isCommentsOpen: boolean;
  onToggleComments: () => void;
  isOutlineOpen?: boolean;
  onToggleOutline?: () => void;
  onOpenFind?: () => void;
  onOpenPageSetup?: () => void;
  onOpenHistory: () => void;
  getHtml: () => string;
  onSharesChanged: (shares: ShareDTO[]) => void;
  onLinkAccessChanged?: (next: { linkAccess: LinkAccess; linkRole: ShareRole }) => void;
  onOwnershipTransferred?: (detail: DocumentDetailDTO) => void;
  onSaveTitle: (title: string) => Promise<boolean>;
  onManualSave: () => Promise<void>;
  onRetrySave: () => Promise<void>;
}

export function EditorHeader({
  editor,
  documentId,
  title,
  owner,
  shares,
  linkAccess,
  linkRole,
  role,
  canEdit,
  editorMode,
  onEditorModeChange,
  saveStatus,
  currentUserId,
  collaborators,
  followingUserId,
  onFollowUser,
  openCommentsCount,
  isCommentsOpen,
  onToggleComments,
  isOutlineOpen,
  onToggleOutline,
  onOpenFind,
  onOpenPageSetup,
  onOpenHistory,
  getHtml,
  onSharesChanged,
  onLinkAccessChanged,
  onOwnershipTransferred,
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
    <header className="no-print shrink-0 border-b border-border/75 bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <Tooltip>
            <TooltipTrigger
              render={
                <Link
                  href="/documents"
                  aria-label="Back to documents"
                  className="group/home inline-flex shrink-0 items-center gap-1 rounded-xl border border-border/70 bg-card/90 p-1 pr-2 shadow-2xs transition-all duration-150 hover:border-primary/40 hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring"
                />
              }
            >
              <BrandMark size="sm" />
              <ChevronLeft className="size-3.5 text-muted-foreground transition-transform duration-150 group-hover/home:-translate-x-0.5 group-hover/home:text-foreground" />
            </TooltipTrigger>
            <TooltipContent>All documents</TooltipContent>
          </Tooltip>

          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex min-w-0 items-center gap-2">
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
                  className="h-7 w-full max-w-[260px] px-2 text-[15px] font-semibold sm:max-w-[320px]"
                />
              ) : canEdit ? (
                <button
                  type="button"
                  onClick={() => setIsEditingTitle(true)}
                  title={`${title} — Click to rename`}
                  className="group/title inline-flex min-w-0 max-w-[140px] items-center gap-1.5 rounded-lg px-1.5 py-0.5 text-left text-[15px] font-semibold tracking-tight text-foreground transition-colors duration-150 hover:bg-muted/75 focus-visible:outline-2 focus-visible:outline-ring sm:max-w-[210px] md:max-w-[230px] lg:max-w-[270px] xl:max-w-[320px]"
                >
                  <span className="truncate">{title}</span>
                  <Pencil className="size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-150 group-hover/title:opacity-100" />
                </button>
              ) : (
                <span
                  title={title}
                  className="block min-w-0 max-w-[140px] truncate px-1.5 py-0.5 text-[15px] font-semibold tracking-tight text-foreground sm:max-w-[210px] md:max-w-[230px] lg:max-w-[270px] xl:max-w-[320px]"
                >
                  {title}
                </span>
              )}

              {canEdit && (
                <div className="hidden items-center sm:flex">
                  <SaveStatusIndicator
                    status={saveStatus}
                    onRetry={() => void onRetrySave()}
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 px-1.5 text-[11px] text-muted-foreground">
              <RoleBadge role={role} className="h-4 shrink-0 px-1.5 text-[10px]" />
              <span className="hidden min-w-0 items-center gap-1.5 truncate sm:inline-flex">
                <UserAvatar
                  name={owner.name}
                  image={owner.image}
                  avatarColor={owner.avatarColor}
                  size="sm"
                  className="size-3.5 shrink-0"
                />
                <span className="truncate">{attribution}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-0.5 rounded-xl border border-border/75 bg-muted/45 p-1 shadow-2xs sm:gap-1">
            {canEdit && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-label="Save version"
                      disabled={saveStatus === "saving"}
                      onClick={() => void onManualSave()}
                      className="h-8 gap-1.5 rounded-lg px-2 text-xs font-medium hover:bg-card xl:px-2.5"
                    />
                  }
                >
                  {saveStatus === "saving" ? (
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                  ) : (
                    <Save className="size-3.5 text-primary" />
                  )}
                  <span className="hidden xl:inline">Save version</span>
                </TooltipTrigger>
                <TooltipContent>Save version snapshot</TooltipContent>
              </Tooltip>
            )}

            <EditorHeaderActions
              editor={editor}
              documentId={documentId}
              documentTitle={title}
              effectiveRole={role}
              editorMode={editorMode}
              onEditorModeChange={onEditorModeChange}
              owner={owner}
              shares={shares}
              linkAccess={linkAccess}
              linkRole={linkRole}
              currentUserId={currentUserId}
              collaborators={collaborators}
              followingUserId={followingUserId}
              onFollowUser={onFollowUser}
              openCommentsCount={openCommentsCount}
              isCommentsOpen={isCommentsOpen}
              onToggleComments={onToggleComments}
              isOutlineOpen={isOutlineOpen}
              onToggleOutline={onToggleOutline}
              onOpenFind={onOpenFind}
              onOpenPageSetup={onOpenPageSetup}
              onOpenHistory={onOpenHistory}
              getHtml={getHtml}
              onSharesChanged={onSharesChanged}
              onLinkAccessChanged={onLinkAccessChanged}
              onOwnershipTransferred={onOwnershipTransferred}
            />
          </div>

          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
