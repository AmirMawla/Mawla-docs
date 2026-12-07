import type { PresenceDTO } from "@/domain/types";

export function orderAndDeduplicatePresence(
  collaborators: PresenceDTO[],
  currentUserId: string | null
): PresenceDTO[] {
  const deduped = new Map<string, PresenceDTO>();
  for (const person of collaborators) {
    if (!deduped.has(person.id)) {
      deduped.set(person.id, person);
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
