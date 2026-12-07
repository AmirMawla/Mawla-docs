"use client";

import { useMemo } from "react";
import type { PresenceDTO } from "@/domain/types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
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
import { orderAndDeduplicatePresence } from "@/features/collaboration/utils/presence-helpers";
import { getInitials } from "@/lib/format/date";

const MAX_VISIBLE_AVATARS = 4;

interface PresenceAvatarsProps {
  collaborators: PresenceDTO[];
  currentUserId: string | null;
}

export function PresenceAvatars({
  collaborators,
  currentUserId,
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

  return (
    <div
      aria-label="Active collaborators"
      className="flex items-center gap-2"
    >
      <div className="flex items-center -space-x-1.5">
        {visible.map((person) => {
          const isSelf = person.id === currentUserId;
          return (
            <Tooltip key={person.id}>
              <TooltipTrigger
                render={
                  <div className="relative animate-in fade-in zoom-in-95 duration-150 motion-reduce:animate-none" />
                }
              >
                <Avatar
                  size="sm"
                  style={{ boxShadow: `0 0 0 2px ${person.avatarColor}` }}
                  className="ring-offset-background transition-transform duration-150 hover:z-10 hover:scale-105"
                >
                  <AvatarFallback
                    style={{ backgroundColor: person.avatarColor }}
                    className="text-[10px] font-semibold text-white"
                  >
                    {getInitials(person.name)}
                  </AvatarFallback>
                </Avatar>
                <span
                  aria-hidden="true"
                  className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full bg-emerald-500 ring-2 ring-background"
                />
              </TooltipTrigger>
              <TooltipContent>
                <span className="font-medium">{person.name}</span>
                <span className="text-background/80">
                  {" "}
                  · {isSelf ? "You" : "Viewing now"}
                </span>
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
              <DropdownMenuLabel>
                Viewing now ({ordered.length})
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
                        className="size-2 shrink-0 rounded-full bg-emerald-500"
                        aria-hidden="true"
                      />
                      <Avatar size="sm">
                        <AvatarFallback
                          style={{ backgroundColor: person.avatarColor }}
                          className="text-[10px] font-semibold text-white"
                        >
                          {getInitials(person.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="truncate text-xs font-medium">
                        {person.name}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {isSelf ? "You" : "Viewing"}
                    </span>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {ordered.length === 1 && (
        <span className="hidden text-xs text-muted-foreground lg:inline">
          Only you
        </span>
      )}
    </div>
  );
}
