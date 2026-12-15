"use client";

import { useMemo } from "react";
import { UserAvatar } from "@/components/shared/user-avatar";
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  type LivePresenceCollaborator,
  orderAndDeduplicatePresence,
} from "@/features/collaboration/utils/presence-helpers";
import { cn } from "@/lib/utils";

const MAX_VISIBLE_AVATARS = 4;

interface PresenceAvatarsProps {
  collaborators: LivePresenceCollaborator[];
  currentUserId: string | null;
  followingUserId?: string | null;
  onFollowUser?: (userId: string | null) => void;
}

export function PresenceAvatars({
  collaborators,
  currentUserId,
  followingUserId = null,
  onFollowUser,
}: PresenceAvatarsProps) {
  const ordered = useMemo(
    () => orderAndDeduplicatePresence(collaborators, currentUserId),
    [collaborators, currentUserId]
  );

  if (ordered.length === 0) {
    return (
      <span className="hidden text-xs text-muted-foreground lg:inline">
        Only you
      </span>
    );
  }

  const visible = ordered.slice(0, MAX_VISIBLE_AVATARS);
  const overflowCount = ordered.length - visible.length;
  const activeRemoteTypers = ordered.filter(
    (person) => person.id !== currentUserId && person.isTyping
  );
  const followedPerson = followingUserId
    ? ordered.find((p) => p.id === followingUserId) ?? null
    : null;

  return (
    <div
      aria-label="Active collaborators"
      className="flex items-center gap-2"
    >
      <div className="flex items-center -space-x-1.5">
        {visible.map((person) => {
          const isSelf = person.id === currentUserId;
          const isFollowing = Boolean(
            !isSelf && followingUserId && person.id === followingUserId
          );
          const statusLabel = isSelf
            ? person.isTyping
              ? "You · Editing"
              : "You"
            : isFollowing
              ? "Following viewport · Click to stop"
              : person.isTyping
                ? "Writing now · Click to follow"
                : "Active now · Click to follow";

          return (
            <Tooltip key={person.id}>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    disabled={isSelf || !onFollowUser}
                    onClick={() => {
                      if (!isSelf && onFollowUser) {
                        onFollowUser(isFollowing ? null : person.id);
                      }
                    }}
                    aria-label={
                      isSelf
                        ? `${person.name} (you)`
                        : isFollowing
                          ? `Stop following ${person.name}`
                          : `Follow ${person.name}`
                    }
                    className={cn(
                      "relative rounded-full animate-in fade-in zoom-in-95 duration-150 motion-reduce:animate-none focus:outline-none",
                      !isSelf && onFollowUser && "cursor-pointer",
                      isFollowing && "ring-2 ring-primary ring-offset-2 ring-offset-background"
                    )}
                  />
                }
              >
                <UserAvatar
                  name={person.name}
                  image={person.image}
                  avatarColor={person.avatarColor}
                  size="sm"
                  style={{ boxShadow: `0 0 0 2px ${person.avatarColor}` }}
                  className={cn(
                    "ring-offset-background transition-transform duration-150 hover:z-10 hover:scale-105",
                    !isSelf && person.isTyping && "scale-105"
                  )}
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -right-0.5 -bottom-0.5 size-2 rounded-full bg-emerald-500 ring-2 ring-background",
                    person.isTyping && !isSelf && "animate-pulse"
                  )}
                />
              </TooltipTrigger>
              <TooltipContent>
                <span className="font-medium">{person.name}</span>
                <span className="text-background/80"> · {statusLabel}</span>
              </TooltipContent>
            </Tooltip>
          );
        })}

        {overflowCount > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-xs"
                  aria-label={`${overflowCount} more active collaborators`}
                  className="z-10 ml-1 size-6 rounded-full border border-border text-[10px] font-semibold"
                />
              }
            >
              +{overflowCount}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  Active now ({ordered.length})
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
              {ordered.map((person) => {
                const isSelf = person.id === currentUserId;
                return (
                  <DropdownMenuItem
                    key={person.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={cn(
                          "size-2 shrink-0 rounded-full bg-emerald-500",
                          person.isTyping && !isSelf && "animate-pulse"
                        )}
                        aria-hidden="true"
                      />
                      <UserAvatar
                        name={person.name}
                        image={person.image}
                        avatarColor={person.avatarColor}
                        size="sm"
                      />
                      <span className="truncate text-xs font-medium">
                        {person.name}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {isSelf
                        ? "You"
                        : person.isTyping
                          ? "Writing"
                          : "Active"}
                    </span>
                  </DropdownMenuItem>
                );
              })}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {followedPerson ? (
        <button
          type="button"
          onClick={() => onFollowUser?.(null)}
          className="hidden items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/15 lg:inline-flex"
        >
          <span className="size-1.5 animate-pulse rounded-full bg-primary" />
          Following {followedPerson.name.split(" ")[0]} · Stop
        </button>
      ) : activeRemoteTypers.length > 0 ? (
        <span className="hidden items-center gap-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary lg:inline-flex">
          <span className="size-1.5 animate-pulse rounded-full bg-primary" />
          {activeRemoteTypers.length === 1
            ? `${activeRemoteTypers[0].name.split(" ")[0]} editing…`
            : `${activeRemoteTypers.length} editing…`}
        </span>
      ) : (
        ordered.length === 1 && (
          <span className="hidden text-xs text-muted-foreground lg:inline">
            Only you
          </span>
        )
      )}
    </div>
  );
}
