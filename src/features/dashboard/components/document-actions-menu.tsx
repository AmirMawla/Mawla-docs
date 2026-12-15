"use client";

import Link from "next/link";
import {
  ExternalLink,
  FolderInput,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Star,
  Tag,
  Trash2,
} from "lucide-react";
import type { DocumentListItemDTO, FolderDTO, Role } from "@/domain/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const EDIT_ROLES: readonly Role[] = ["OWNER", "EDITOR"];
const OWNER_ROLE: Role = "OWNER";

interface DocumentActionsMenuProps {
  document: DocumentListItemDTO;
  folders?: FolderDTO[];
  isTrashView?: boolean;
  onRename: (doc: DocumentListItemDTO) => void;
  onDelete: (doc: DocumentListItemDTO) => void;
  onToggleStar?: (doc: DocumentListItemDTO) => void;
  onMoveToFolder?: (doc: DocumentListItemDTO, folderId: string | null) => void;
  onEditTags?: (doc: DocumentListItemDTO) => void;
  onRestore?: (doc: DocumentListItemDTO) => void;
}

export function DocumentActionsMenu({
  document,
  folders = [],
  isTrashView = false,
  onRename,
  onDelete,
  onToggleStar,
  onMoveToFolder,
  onEditTags,
  onRestore,
}: DocumentActionsMenuProps) {
  const canRename = EDIT_ROLES.includes(document.role);
  const isOwner = document.role === OWNER_ROLE;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${document.title}`}
              className="text-muted-foreground transition-colors duration-150 hover:text-foreground"
            />
          }
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {isTrashView ? (
            <>
              {onRestore && (
                <DropdownMenuItem
                  onClick={() => onRestore(document)}
                  className="cursor-pointer"
                >
                  <RotateCcw className="size-3.5 text-emerald-600" />
                  Restore
                </DropdownMenuItem>
              )}
              {isOwner && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onDelete(document)}
                    className="cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    Delete forever
                  </DropdownMenuItem>
                </>
              )}
            </>
          ) : (
            <>
              <DropdownMenuItem
                render={<Link href={`/documents/${document.id}`} />}
                className="cursor-pointer"
              >
                <ExternalLink className="size-3.5 text-muted-foreground" />
                Open
              </DropdownMenuItem>

              {onToggleStar && (
                <DropdownMenuItem
                  onClick={() => onToggleStar(document)}
                  className="cursor-pointer"
                >
                  <Star
                    className={
                      document.isStarred
                        ? "size-3.5 fill-amber-400 text-amber-500"
                        : "size-3.5 text-muted-foreground"
                    }
                  />
                  {document.isStarred ? "Remove star" : "Star document"}
                </DropdownMenuItem>
              )}

              {canRename && (
                <DropdownMenuItem
                  onClick={() => onRename(document)}
                  className="cursor-pointer"
                >
                  <Pencil className="size-3.5 text-muted-foreground" />
                  Rename
                </DropdownMenuItem>
              )}

              {isOwner && onEditTags && (
                <DropdownMenuItem
                  onClick={() => onEditTags(document)}
                  className="cursor-pointer"
                >
                  <Tag className="size-3.5 text-muted-foreground" />
                  Edit tags
                </DropdownMenuItem>
              )}

              {isOwner && onMoveToFolder && folders.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="flex items-center gap-1.5 text-[11px]">
                      <FolderInput className="size-3" />
                      Move to folder
                    </DropdownMenuLabel>
                    {document.folderId && (
                      <DropdownMenuItem
                        onClick={() => onMoveToFolder(document, null)}
                        className="cursor-pointer pl-6 text-xs text-muted-foreground"
                      >
                        Unfiled (Root)
                      </DropdownMenuItem>
                    )}
                    {folders.map((folder) => (
                      <DropdownMenuItem
                        key={folder.id}
                        disabled={document.folderId === folder.id}
                        onClick={() => onMoveToFolder(document, folder.id)}
                        className="cursor-pointer pl-6 text-xs"
                      >
                        {folder.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </>
              )}

              {isOwner && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onDelete(document)}
                    className="cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    Move to Trash
                  </DropdownMenuItem>
                </>
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
