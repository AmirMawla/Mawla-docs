"use client";

import { Crown, Trash2 } from "lucide-react";
import type { Role, ShareDTO, ShareRole, UserDTO } from "@/domain/types";
import { RoleBadge } from "@/components/shared/role-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { SHARE_ROLE_LABELS } from "@/features/sharing/utils/share-helpers";

const OWNER_ROLE: Role = "OWNER";

export function OwnerMemberRow({ owner }: { owner: UserDTO }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <UserAvatar
          name={owner.name}
          image={owner.image}
          avatarColor={owner.avatarColor}
          size="sm"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {owner.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">{owner.email}</p>
        </div>
      </div>
      <RoleBadge role={OWNER_ROLE} />
    </div>
  );
}

interface SharedMemberRowProps {
  share: ShareDTO;
  canManage: boolean;
  isBusy: boolean;
  onChangeRole: (share: ShareDTO, nextRole: ShareRole) => void;
  onRevoke: (share: ShareDTO) => void;
  onTransferOwnership?: (share: ShareDTO) => void;
}

export function SharedMemberRow({
  share,
  canManage,
  isBusy,
  onChangeRole,
  onRevoke,
  onTransferOwnership,
}: SharedMemberRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/40">
      <div className="flex min-w-0 items-center gap-2.5">
        <UserAvatar
          name={share.user.name}
          image={share.user.image}
          avatarColor={share.user.avatarColor}
          size="sm"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {share.user.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {share.user.email}
          </p>
        </div>
      </div>

      {canManage ? (
        <div className="flex shrink-0 items-center gap-1.5">
          <Select
            value={share.role}
            disabled={isBusy}
            onValueChange={(val) => {
              if (val) onChangeRole(share, val as ShareRole);
            }}
          >
            <SelectTrigger
              size="sm"
              aria-label={`Change role for ${share.user.name}`}
              className="h-7 w-28 text-xs"
            >
              <SelectValue>{SHARE_ROLE_LABELS[share.role]}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="VIEWER">Viewer</SelectItem>
              <SelectItem value="COMMENTER">Commenter</SelectItem>
              <SelectItem value="EDITOR">Editor</SelectItem>
            </SelectContent>
          </Select>

          {onTransferOwnership && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={isBusy}
                    aria-label={`Transfer ownership to ${share.user.name}`}
                    onClick={() => onTransferOwnership(share)}
                    className="size-7 text-muted-foreground hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400"
                  />
                }
              >
                <Crown className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent>Make owner</TooltipContent>
            </Tooltip>
          )}

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={isBusy}
                  aria-label={`Remove access for ${share.user.name}`}
                  onClick={() => onRevoke(share)}
                  className="size-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                />
              }
            >
              <Trash2 className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent>Remove access</TooltipContent>
          </Tooltip>
        </div>
      ) : (
        <RoleBadge role={share.role} />
      )}
    </div>
  );
}
