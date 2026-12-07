import { describe, expect, it } from "vitest";
import type { PresenceDTO } from "@/domain/types";
import { orderAndDeduplicatePresence } from "@/features/collaboration/utils/presence-helpers";
import { TEST_USERS } from "../helpers/builders";

describe("collaboration presence utils", () => {
  it("deduplicates collaborators by userId and orders current user first", () => {
    const now = new Date("2026-12-07T12:00:00.000Z");
    const list: PresenceDTO[] = [
      { ...TEST_USERS.sara, lastSeenAt: now },
      { ...TEST_USERS.omar, lastSeenAt: now },
      { ...TEST_USERS.sara, lastSeenAt: now },
      { ...TEST_USERS.amir, lastSeenAt: now },
    ];

    const orderedForOmar = orderAndDeduplicatePresence(list, TEST_USERS.omar.id);
    expect(orderedForOmar.map((u) => u.id)).toEqual([
      TEST_USERS.omar.id,
      TEST_USERS.amir.id,
      TEST_USERS.sara.id,
    ]);
  });
});
