import type { PresenceDTO } from "@/domain/types";

export interface LivePresenceCollaborator extends PresenceDTO {
  isTyping?: boolean;
  viewportTopRatio?: number | null;
}

export function orderAndDeduplicatePresence(
  collaborators: LivePresenceCollaborator[],
  currentUserId: string | null
): LivePresenceCollaborator[] {
  const deduped = new Map<string, LivePresenceCollaborator>();
  for (const person of collaborators) {
    const existing = deduped.get(person.id);
    if (!existing) {
      deduped.set(person.id, person);
    } else {
      deduped.set(person.id, {
        ...existing,
        isTyping: Boolean(existing.isTyping || person.isTyping),
        viewportTopRatio:
          person.viewportTopRatio ?? existing.viewportTopRatio ?? null,
      });
    }
  }

  const list = Array.from(deduped.values());
  if (!currentUserId) return list;

  return list.sort((a, b) => {
    if (a.id === currentUserId) return -1;
    if (b.id === currentUserId) return 1;
    return a.name.localeCompare(b.name);
  });
}
