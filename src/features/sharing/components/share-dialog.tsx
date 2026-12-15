"use client";

import { useState } from "react";
import { Check, Globe, Link2, Lock, Share2 } from "lucide-react";
import { toast } from "sonner";
import { canManageShares } from "@/domain/policies/document.policy";
import type {
  DocumentDetailDTO,
  LinkAccess,
  Role,
  ShareDTO,
  ShareRole,
  UserDTO,
} from "@/domain/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InviteMemberForm } from "@/features/sharing/components/invite-member-form";
import {
  OwnerMemberRow,
  SharedMemberRow,
} from "@/features/sharing/components/share-member-row";
import { useDocumentShares } from "@/features/sharing/hooks/use-document-shares";
import { SHARE_ROLE_LABELS } from "@/features/sharing/utils/share-helpers";
import { ApiClientError, sharesApi } from "@/lib/api-client";

interface ShareControlProps {
  documentId: string;
  documentTitle: string;
  effectiveRole: Role;
  owner: UserDTO;
  initialShares: ShareDTO[];
  linkAccess?: LinkAccess;
  linkRole?: ShareRole;
  users?: UserDTO[];
  onSharesChanged?: (shares: ShareDTO[]) => void;
  onLinkAccessChanged?: (next: {
    linkAccess: LinkAccess;
    linkRole: ShareRole;
  }) => void;
  onOwnershipTransferred?: (detail: DocumentDetailDTO) => void;
}

export function ShareControl({
  documentId,
  documentTitle,
  effectiveRole,
  owner,
  initialShares,
  linkAccess = "RESTRICTED",
  linkRole = "VIEWER",
  users = [],
  onSharesChanged,
  onLinkAccessChanged,
  onOwnershipTransferred,
}: ShareControlProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savingLink, setSavingLink] = useState(false);
  const [confirmTransferTarget, setConfirmTransferTarget] =
    useState<ShareDTO | null>(null);
  const [isTransferring, setIsTransferring] = useState(false);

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

  async function handleUpdateLink(
    nextAccess: LinkAccess,
    nextRole: ShareRole
  ) {
    if (!canManage || savingLink) return;
    setSavingLink(true);
    try {
      const updated = await sharesApi.updateLinkAccess(documentId, {
        linkAccess: nextAccess,
        linkRole: nextRole,
      });
      onLinkAccessChanged?.(updated);
      toast.success(
        updated.linkAccess === "ANYONE_WITH_LINK"
          ? `Link sharing enabled (${SHARE_ROLE_LABELS[updated.linkRole]})`
          : "Link access set to Restricted"
      );
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to update link access"
      );
    } finally {
      setSavingLink(false);
    }
  }

  async function handleConfirmTransfer() {
    if (!confirmTransferTarget || isTransferring) return;
    setIsTransferring(true);
    try {
      const { document: updated } = await sharesApi.transferOwnership(
        documentId,
        confirmTransferTarget.userId
      );
      onOwnershipTransferred?.(updated);
      setConfirmTransferTarget(null);
      toast.success(`Ownership transferred to ${confirmTransferTarget.user.name}`);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to transfer ownership"
      );
    } finally {
      setIsTransferring(false);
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
                ? "Invite teammates, configure general link access, or transfer ownership."
                : "Only the owner can change sharing settings."}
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
            <div className="max-h-52 space-y-0.5 overflow-y-auto py-1">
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
                  onTransferOwnership={
                    canManage ? (target) => setConfirmTransferTarget(target) : undefined
                  }
                />
              ))}
            </div>
          </div>

          {confirmTransferTarget && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
              <p className="font-medium text-foreground">
                Transfer ownership to {confirmTransferTarget.user.name}?
              </p>
              <p className="mt-0.5 text-muted-foreground">
                You will become an Editor and only the new owner can delete or manage sharing.
              </p>
              <div className="mt-2.5 flex justify-end gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => setConfirmTransferTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="xs"
                  disabled={isTransferring}
                  onClick={() => void handleConfirmTransfer()}
                >
                  {isTransferring ? "Transferring..." : "Confirm transfer"}
                </Button>
              </div>
            </div>
          )}

          {/* General Access */}
          <div className="rounded-xl border border-border/80 bg-muted/30 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg border border-border/70 bg-background">
                  {linkAccess === "ANYONE_WITH_LINK" ? (
                    <Globe className="size-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Lock className="size-4 text-muted-foreground" />
                  )}
                </span>
                <div>
                  <p className="text-xs font-medium text-foreground">
                    General access
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {linkAccess === "ANYONE_WITH_LINK"
                      ? `Anyone signed in with the link can act as ${SHARE_ROLE_LABELS[linkRole].toLowerCase()}`
                      : "Only invited people can open this document"}
                  </p>
                </div>
              </div>

              {canManage && (
                <div className="flex items-center gap-1.5">
                  <Select
                    value={linkAccess}
                    disabled={savingLink}
                    onValueChange={(val) => {
                      if (val) {
                        void handleUpdateLink(val as LinkAccess, linkRole);
                      }
                    }}
                  >
                    <SelectTrigger
                      size="sm"
                      aria-label="General link access level"
                      className="h-7 w-36 text-xs"
                    >
                      <SelectValue>
                        {linkAccess === "ANYONE_WITH_LINK"
                          ? "Anyone with link"
                          : "Restricted"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent align="end">
                      <SelectItem value="RESTRICTED">Restricted</SelectItem>
                      <SelectItem value="ANYONE_WITH_LINK">
                        Anyone with link
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  {linkAccess === "ANYONE_WITH_LINK" && (
                    <Select
                      value={linkRole}
                      disabled={savingLink}
                      onValueChange={(val) => {
                        if (val) {
                          void handleUpdateLink(linkAccess, val as ShareRole);
                        }
                      }}
                    >
                      <SelectTrigger
                        size="sm"
                        aria-label="General link role"
                        className="h-7 w-28 text-xs"
                      >
                        <SelectValue>{SHARE_ROLE_LABELS[linkRole]}</SelectValue>
                      </SelectTrigger>
                      <SelectContent align="end">
                        <SelectItem value="VIEWER">Viewer</SelectItem>
                        <SelectItem value="COMMENTER">Commenter</SelectItem>
                        <SelectItem value="EDITOR">Editor</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="items-center sm:justify-between">
            <span className="text-xs text-muted-foreground">
              {linkAccess === "ANYONE_WITH_LINK"
                ? `Link role: ${SHARE_ROLE_LABELS[linkRole]}`
                : "Restricted access enabled"}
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
