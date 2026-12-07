import { describe, expect, it } from "vitest";
import {
  getInviteSuggestions,
  resolveInviteCandidate,
  validateShareEmail,
} from "@/features/sharing/utils/share-helpers";
import { buildShare, TEST_USERS } from "../helpers/builders";

describe("sharing utils", () => {
  it("validates share emails", () => {
    expect(validateShareEmail("  ")).toBe("Please enter a team member's email.");
    expect(validateShareEmail("bad-email")).toBe(
      "Please enter a valid email address."
    );
    expect(validateShareEmail("sara@ajaia.ai")).toBeNull();
  });

  it("filters invite suggestions excluding owner and already-shared users", () => {
    const shares = [buildShare({ userId: TEST_USERS.sara.id, user: TEST_USERS.sara })];
    const suggestions = getInviteSuggestions({
      query: "",
      users: [TEST_USERS.amir, TEST_USERS.sara, TEST_USERS.omar],
      ownerId: TEST_USERS.amir.id,
      shares,
    });

    expect(suggestions.map((u) => u.id)).toEqual([TEST_USERS.omar.id]);
    expect(
      getInviteSuggestions({
        query: "khaled",
        users: [TEST_USERS.amir, TEST_USERS.sara, TEST_USERS.omar],
        ownerId: TEST_USERS.amir.id,
        shares,
      }).map((u) => u.id)
    ).toEqual([TEST_USERS.omar.id]);
  });

  it("resolves invite candidates for owner, already-shared, unknown, and valid team members", () => {
    const shares = [buildShare({ userId: TEST_USERS.sara.id, user: TEST_USERS.sara })];
    const allUsers = [TEST_USERS.amir, TEST_USERS.sara, TEST_USERS.omar];

    expect(
      resolveInviteCandidate({
        rawEmail: TEST_USERS.amir.email,
        users: allUsers,
        owner: TEST_USERS.amir,
        shares,
      })
    ).toEqual({
      status: "owner",
      error: "That person already owns this document.",
    });

    expect(
      resolveInviteCandidate({
        rawEmail: "unknown@ajaia.ai",
        users: allUsers,
        owner: TEST_USERS.amir,
        shares,
      })
    ).toEqual({
      status: "unknown",
      error: "No team member with that email.",
    });

    expect(
      resolveInviteCandidate({
        rawEmail: TEST_USERS.sara.email,
        users: allUsers,
        owner: TEST_USERS.amir,
        shares,
      }).status
    ).toBe("already-shared");

    expect(
      resolveInviteCandidate({
        rawEmail: " OMAR@AJAIA.AI ",
        users: allUsers,
        owner: TEST_USERS.amir,
        shares,
      })
    ).toEqual({ status: "ready", user: TEST_USERS.omar });
  });
});
