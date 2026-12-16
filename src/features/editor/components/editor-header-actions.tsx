"use client";

import type { Editor } from "@tiptap/react";
import {
  FileDown,
  FileText,
  History,
  ListTree,
  MessageSquare,
  MoreHorizontal,
  Search,
  Settings2,
} from "lucide-react";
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
import type { LivePresenceCollaborator } from "@/features/collaboration";
import { ModeAndSuggestionsBar } from "@/features/editor/components/suggestions-popover";
import type { EditorMode } from "@/lib/tiptap/suggestion-extension";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PresenceAvatars } from "@/features/collaboration";
import {
  downloadMarkdownFile,
  ExportMenu,
  triggerDocxDownload,
  triggerHtmlDownload,
  triggerPdfDownload,
} from "@/features/export";
import { ShareControl } from "@/features/sharing";
import { cn } from "@/lib/utils";

interface EditorHeaderActionsProps {
  editor: Editor | null;
  documentId: string;
  documentTitle: string;
  effectiveRole: Role;
  editorMode: EditorMode;
  onEditorModeChange: (mode: EditorMode) => void;
  owner: UserDTO;
  shares: ShareDTO[];
  linkAccess?: LinkAccess;
  linkRole?: ShareRole;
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
}

/**
 * Header action slot ordered left-to-right:
 * Presence avatars | Comments | History | Export | Share.
 * Below 768px, Comments, History, and Export collapse into a "..." overflow menu.
 */
export function EditorHeaderActions({
  editor,
  documentId,
  documentTitle,
  effectiveRole,
  editorMode,
  onEditorModeChange,
  owner,
  shares,
  linkAccess,
  linkRole,
  currentUserId,
  collaborators,
  followingUserId,
  onFollowUser,
  openCommentsCount,
  isCommentsOpen,
  onToggleComments,
  isOutlineOpen = false,
  onToggleOutline,
  onOpenFind,
  onOpenPageSetup,
  onOpenHistory,
  getHtml,
  onSharesChanged,
  onLinkAccessChanged,
  onOwnershipTransferred,
}: EditorHeaderActionsProps) {
  return (
    <div className="flex items-center gap-1 sm:gap-1.5">
      <PresenceAvatars
        collaborators={collaborators}
        currentUserId={currentUserId}
        followingUserId={followingUserId}
        onFollowUser={onFollowUser}
      />

      <ModeAndSuggestionsBar
        editor={editor}
        effectiveRole={effectiveRole}
        mode={editorMode}
        onModeChange={onEditorModeChange}
      />

      <div className="hidden items-center gap-1 md:flex">
        {onToggleOutline && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant={isOutlineOpen ? "secondary" : "ghost"}
                  size="icon-sm"
                  aria-label="Toggle document outline"
                  aria-pressed={isOutlineOpen}
                  onClick={onToggleOutline}
                  className="size-8 text-muted-foreground hover:text-foreground"
                />
              }
            >
              <ListTree className="size-4" />
            </TooltipTrigger>
            <TooltipContent>Document outline</TooltipContent>
          </Tooltip>
        )}

        {onOpenFind && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Find and replace"
                  onClick={onOpenFind}
                  className="size-8 text-muted-foreground hover:text-foreground"
                />
              }
            >
              <Search className="size-4" />
            </TooltipTrigger>
            <TooltipContent>Find &amp; replace (⌘F)</TooltipContent>
          </Tooltip>
        )}

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant={isCommentsOpen ? "secondary" : "ghost"}
                size="sm"
                aria-label={`Toggle comments (${openCommentsCount} open)`}
                aria-pressed={isCommentsOpen}
                onClick={onToggleComments}
                className={cn("h-8 gap-1.5 px-2 text-xs")}
              />
            }
          >
            <MessageSquare className="size-3.5" />
            {openCommentsCount > 0 && (
              <Badge
                variant="secondary"
                className="h-4 min-w-4 px-1 text-[10px]"
              >
                {openCommentsCount}
              </Badge>
            )}
          </TooltipTrigger>
          <TooltipContent>Comments ({openCommentsCount} open)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Open version history"
                onClick={onOpenHistory}
                className="size-8 text-muted-foreground hover:text-foreground"
              />
            }
          >
            <History className="size-4" />
          </TooltipTrigger>
          <TooltipContent>Version history</TooltipContent>
        </Tooltip>

        <ExportMenu title={documentTitle} getHtml={getHtml} />
      </div>

      <div className="flex md:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="More document actions"
                className="size-10 sm:size-8"
              />
            }
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {onToggleOutline && (
              <DropdownMenuItem
                onClick={onToggleOutline}
                className="cursor-pointer gap-2"
              >
                <ListTree className="size-3.5 text-muted-foreground" />
                {isOutlineOpen ? "Hide outline" : "Show outline"}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              onClick={onToggleComments}
              className="flex cursor-pointer items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <MessageSquare className="size-3.5 text-muted-foreground" />
                Comments
              </span>
              {openCommentsCount > 0 && (
                <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                  {openCommentsCount}
                </Badge>
              )}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={onOpenHistory}
              className="cursor-pointer gap-2"
            >
              <History className="size-3.5 text-muted-foreground" />
              Version history
            </DropdownMenuItem>
            {onOpenFind && (
              <DropdownMenuItem
                onClick={onOpenFind}
                className="cursor-pointer gap-2"
              >
                <Search className="size-3.5 text-muted-foreground" />
                Find &amp; replace
              </DropdownMenuItem>
            )}
            {onOpenPageSetup && (
              <DropdownMenuItem
                onClick={onOpenPageSetup}
                className="cursor-pointer gap-2"
              >
                <Settings2 className="size-3.5 text-muted-foreground" />
                Page setup
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => void triggerDocxDownload(documentTitle, getHtml())}
              className="cursor-pointer gap-2"
            >
              <FileText className="size-3.5 text-muted-foreground" />
              Download as Word (.docx)
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                const filename = downloadMarkdownFile(getHtml(), documentTitle);
                toast.success(`Downloaded ${filename}`);
              }}
              className="cursor-pointer gap-2"
            >
              <FileDown className="size-3.5 text-muted-foreground" />
              Download as Markdown (.md)
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => triggerHtmlDownload(documentTitle, getHtml())}
              className="cursor-pointer gap-2"
            >
              <FileDown className="size-3.5 text-muted-foreground" />
              Download as HTML (.html)
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => triggerPdfDownload(documentTitle, getHtml())}
              className="cursor-pointer gap-2"
            >
              <FileText className="size-3.5 text-muted-foreground" />
              Download as PDF (.pdf)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ShareControl
        documentId={documentId}
        documentTitle={documentTitle}
        effectiveRole={effectiveRole}
        owner={owner}
        initialShares={shares}
        linkAccess={linkAccess}
        linkRole={linkRole}
        onSharesChanged={onSharesChanged}
        onLinkAccessChanged={onLinkAccessChanged}
        onOwnershipTransferred={onOwnershipTransferred}
      />
    </div>
  );
}
