"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { canManageShares } from "@/domain/policies/document.policy";
import type { Role, ShareDTO, UserDTO } from "@/domain/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InviteMemberForm } from "@/features/sharing/components/invite-member-form";
import {
  OwnerMemberRow,
  SharedMemberRow,
} from "@/features/sharing/components/share-member-row";
import { useDocumentShares } from "@/features/sharing/hooks/use-document-shares";

interface ShareControlProps {
  documentId: string;
  documentTitle: string;
  effectiveRole: Role;
  owner: UserDTO;
  initialShares: ShareDTO[];
  users?: UserDTO[];
  onSharesChanged?: (shares: ShareDTO[]) => void;
}

export function ShareControl({
  documentId,
  documentTitle,
  effectiveRole,
  owner,
  initialShares,
  users = [],
  onSharesChanged,
}: ShareControlProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const canManage = canManageShares(effectiveRole);

  const {
    shares,
    isInviting,
    busyUserIds,
    inviteOrUpdate,
    changeRole,
    revokeShare,
  } = useDocumentShares({
    documentId,
    initialShares,
    onSharesChanged,
  });

  async function handleCopyLink() {
    try {
      const url = `${window.location.origin}/documents/${documentId}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy link to clipboard");
    }
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="default"
        onClick={() => setOpen(true)}
        className="h-8 gap-1.5 px-2.5 text-xs"
      >
        <Share2 className="size-3.5" />
        <span className="hidden sm:inline">Share</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="truncate pr-6">
              {canManage ? `Share "${documentTitle}"` : "People with access"}
            </DialogTitle>
            <DialogDescription>
              {canManage
                ? "Invite teammates or manage who can edit and view this document."
                : "Only the owner can change sharing."}
            </DialogDescription>
          </DialogHeader>

          {canManage && (
            <InviteMemberForm
              users={users}
              owner={owner}
              shares={shares}
              isInviting={isInviting}
              onInvite={inviteOrUpdate}
              onUpdateExistingRole={changeRole}
            />
          )}

          <div className="space-y-1">
            <p className="px-2 text-xs font-medium text-muted-foreground">
              People with access ({shares.length + 1})
            </p>
            <div className="max-h-60 space-y-0.5 overflow-y-auto py-1">
              <OwnerMemberRow owner={owner} />
              {shares.map((share) => (
                <SharedMemberRow
                  key={share.id}
                  share={share}
                  canManage={canManage}
                  isBusy={Boolean(busyUserIds[share.userId])}
                  onChangeRole={(target, nextRole) => {
                    void changeRole(target, nextRole);
                  }}
                  onRevoke={(target) => {
                    void revokeShare(target);
                  }}
                />
              ))}
            </div>
          </div>

          <DialogFooter className="items-center sm:justify-between">
            <span className="text-xs text-muted-foreground">
              Only people with access can open this link.
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleCopyLink()}
              className="gap-1.5"
            >
              {copied ? (
                <Check className="size-3.5 text-emerald-600" />
              ) : (
                <Link2 className="size-3.5" />
              )}
              Copy link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
