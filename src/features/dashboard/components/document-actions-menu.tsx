"use client";

import Link from "next/link";
import { ExternalLink, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { DocumentListItemDTO, Role } from "@/domain/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const EDIT_ROLES: readonly Role[] = ["OWNER", "EDITOR"];
const OWNER_ROLE: Role = "OWNER";

interface DocumentActionsMenuProps {
  document: DocumentListItemDTO;
  onRename: (doc: DocumentListItemDTO) => void;
  onDelete: (doc: DocumentListItemDTO) => void;
}

export function DocumentActionsMenu({
  document,
  onRename,
  onDelete,
}: DocumentActionsMenuProps) {
  const canRename = EDIT_ROLES.includes(document.role);
  const canDelete = document.role === OWNER_ROLE;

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
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem
            render={<Link href={`/documents/${document.id}`} />}
            className="cursor-pointer"
          >
            <ExternalLink className="size-3.5 text-muted-foreground" />
            Open
          </DropdownMenuItem>

          {canRename && (
            <DropdownMenuItem
              onClick={() => onRename(document)}
              className="cursor-pointer"
            >
              <Pencil className="size-3.5 text-muted-foreground" />
              Rename
            </DropdownMenuItem>
          )}

          {canDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => onDelete(document)}
                className="cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
