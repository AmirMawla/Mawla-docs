import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as awarenessProtocol from "y-protocols/awareness";
import * as Y from "yjs";
import { HttpCollabProvider } from "@/features/collaboration/providers/http-collab-provider";
import { collabApi } from "@/lib/api-client";

function toBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64");
}

describe("HttpCollabProvider", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("syncs local Yjs updates, applies remote text & avatar awareness, and removes departed carets", async () => {
    const remoteDoc = new Y.Doc();
    remoteDoc.getText("content").insert(0, "Hello from User B");
    const remoteUpdateB64 = toBase64(Y.encodeStateAsUpdate(remoteDoc));

    const remoteAwareness = new awarenessProtocol.Awareness(remoteDoc);
    remoteAwareness.setLocalStateField("user", {
      id: "user_b",
      name: "Omar",
      color: "#2563eb",
      image: "https://ik.imagekit.io/demo/omar.jpg",
      lastTypedAt: Date.now(),
    });
    const remoteAwarenessB64 = toBase64(
      awarenessProtocol.encodeAwarenessUpdate(remoteAwareness, [
        remoteDoc.clientID,
      ])
    );

    const syncMock = vi
      .spyOn(collabApi, "sync")
      .mockResolvedValueOnce({
        epoch: 1,
        seeded: true,
        canSeed: false,
        latestSeq: 1,
        compactedSeq: 0,
        snapshotBase64: null,
        updates: [
          {
            seq: 1,
            clientId: String(remoteDoc.clientID),
            actorId: "user_b",
            updateBase64: remoteUpdateB64,
          },
        ],
        awareness: [
          {
            userId: "user_b",
            clientId: String(remoteDoc.clientID),
            awarenessBase64: remoteAwarenessB64,
          },
        ],
        collaborators: [
          {
            id: "user_b",
            name: "Omar",
            email: "omar@example.com",
            avatarColor: "#2563eb",
            image: "https://ik.imagekit.io/demo/omar.jpg",
            lastSeenAt: new Date(),
          },
        ],
        effectiveRole: "EDITOR",
        title: "Shared Doc",
        updatedAt: new Date(),
      })
      .mockResolvedValueOnce({
        epoch: 1,
        seeded: true,
        canSeed: false,
        latestSeq: 2,
        compactedSeq: 0,
        snapshotBase64: null,
        updates: [],
        awareness: [],
        collaborators: [],
        effectiveRole: "EDITOR",
        title: "Shared Doc",
        updatedAt: new Date(),
      });

    const leaveMock = vi
      .spyOn(collabApi, "leave")
      .mockResolvedValue(undefined);

    const localDoc = new Y.Doc();
    const statuses: string[] = [];
    const provider = new HttpCollabProvider("doc_1", localDoc);
    provider.on("status", ({ status }: { status: string }) => {
      statuses.push(status);
    });
    provider.awareness.setLocalStateField("user", {
      id: "user_a",
      name: "Amir",
      color: "#0f766e",
      image: null,
      lastTypedAt: 0,
    });

    provider.connect();
    await vi.waitFor(() => {
      expect(statuses).toContain("connected");
    });

    expect(localDoc.getText("content").toString()).toBe("Hello from User B");
    expect(provider.awareness.getStates().get(remoteDoc.clientID)).toMatchObject({
      user: {
        id: "user_b",
        name: "Omar",
        image: "https://ik.imagekit.io/demo/omar.jpg",
      },
    });

    // Local typing triggers debounced sync push and clears departed remote awareness
    localDoc.getText("content").insert(17, "!");
    await vi.advanceTimersByTimeAsync(200);

    expect(syncMock).toHaveBeenCalledTimes(2);
    expect(syncMock.mock.calls[1]![1].updateBase64).toBeTruthy();
    expect(syncMock.mock.calls[1]![1].sinceSeq).toBe(1);
    expect(provider.awareness.getStates().has(remoteDoc.clientID)).toBe(false);

    provider.destroy();
    expect(leaveMock).toHaveBeenCalledWith(
      "doc_1",
      String(localDoc.clientID),
      true
    );

    remoteAwareness.destroy();
    remoteDoc.destroy();
    localDoc.destroy();
  });
});
