import { describe, expect, it, vi } from "vitest";
import * as decoding from "lib0/decoding";
import * as encoding from "lib0/encoding";
import { encode } from "next-auth/jwt";
import * as syncProtocol from "y-protocols/sync";
import * as Y from "yjs";
import type { WebSocket } from "ws";
import {
  authenticateWsCookie,
  parseCookieHeader,
} from "@/infrastructure/collab/ws-auth";
import {
  createCollabRoom,
  extractDocumentIdFromWsPath,
  handleClientBinaryMessage,
  type CollabConnection,
} from "@/infrastructure/collab/ws-collab-server";
import {
  WS_MESSAGE_CONTROL,
  WS_MESSAGE_SYNC,
} from "@/lib/collab-events";

describe("WebSocket collaboration auth and RBAC protocol", () => {
  it("extracts valid single-segment documentIds from /ws/docs/:id paths", () => {
    expect(extractDocumentIdFromWsPath("/ws/docs/doc_123")).toBe("doc_123");
    expect(extractDocumentIdFromWsPath("/ws/docs/doc_123?foo=bar")).toBe(
      "doc_123"
    );
    expect(extractDocumentIdFromWsPath("/ws/docs/")).toBeNull();
    expect(extractDocumentIdFromWsPath("/ws/docs/a/b")).toBeNull();
    expect(extractDocumentIdFromWsPath("/other/doc_123")).toBeNull();
  });

  it("authenticates Auth.js v5 JWE session cookies and rejects tampered cookies", async () => {
    const secret = "test-ws-collab-secret-value-12345";
    const prevSecret = process.env.AUTH_SECRET;
    process.env.AUTH_SECRET = secret;

    try {
      const token = await encode({
        token: { id: "user_amir", name: "Amir", email: "amir@ajaia.ai" },
        secret,
        salt: "authjs.session-token",
      });

      const parsed = parseCookieHeader(
        `foo=bar; authjs.session-token=${encodeURIComponent(token)}`
      );
      expect(parsed.foo).toBe("bar");

      const authResult = await authenticateWsCookie(
        `foo=bar; authjs.session-token=${encodeURIComponent(token)}`
      );
      expect(authResult).toEqual({ userId: "user_amir" });

      const invalidResult = await authenticateWsCookie(
        "authjs.session-token=tampered.token.value"
      );
      expect(invalidResult).toBeNull();
    } finally {
      if (prevSecret === undefined) {
        delete process.env.AUTH_SECRET;
      } else {
        process.env.AUTH_SECRET = prevSecret;
      }
    }
  });

  it("enforces VIEWER write protection while syncing EDITOR CRDT updates", () => {
    const room = createCollabRoom("doc_ws_test", () => {});

    const viewerSent: Uint8Array[] = [];
    const editorSent: Uint8Array[] = [];

    const makeMockWs = (sink: Uint8Array[]) =>
      ({
        readyState: 1, // WebSocket.OPEN
        send: vi.fn((data: Uint8Array) => sink.push(data)),
      }) as unknown as WebSocket;

    const viewerConn: CollabConnection = {
      ws: makeMockWs(viewerSent),
      userId: "user_omar",
      role: "VIEWER",
      controlledIds: new Set<number>(),
      isAlive: true,
    };

    const editorConn: CollabConnection = {
      ws: makeMockWs(editorSent),
      userId: "user_sara",
      role: "EDITOR",
      controlledIds: new Set<number>(),
      isAlive: true,
    };

    room.conns.add(viewerConn);
    room.conns.add(editorConn);

    // 1. Viewer attempts to push a Yjs update -> MUST be blocked
    const forgedDoc = new Y.Doc();
    forgedDoc.getText("note").insert(0, "forged viewer edit");
    const forgedEnc = encoding.createEncoder();
    encoding.writeVarUint(forgedEnc, WS_MESSAGE_SYNC);
    syncProtocol.writeUpdate(forgedEnc, Y.encodeStateAsUpdate(forgedDoc));

    handleClientBinaryMessage(
      room,
      viewerConn,
      encoding.toUint8Array(forgedEnc)
    );

    expect(room.doc.getText("note").toString()).toBe("");
    expect(viewerSent.length).toBe(1);
    const rejDec = decoding.createDecoder(viewerSent[0]);
    expect(decoding.readVarUint(rejDec)).toBe(WS_MESSAGE_CONTROL);
    const control = JSON.parse(decoding.readVarString(rejDec)) as {
      type: string;
    };
    expect(control.type).toBe("read-only");

    // 2. Editor sends a Yjs update -> applied & broadcast to viewer
    const editorDoc = new Y.Doc();
    editorDoc.getText("note").insert(0, "legit collaborative edit");
    const editEnc = encoding.createEncoder();
    encoding.writeVarUint(editEnc, WS_MESSAGE_SYNC);
    syncProtocol.writeUpdate(editEnc, Y.encodeStateAsUpdate(editorDoc));

    handleClientBinaryMessage(
      room,
      editorConn,
      encoding.toUint8Array(editEnc)
    );

    expect(room.doc.getText("note").toString()).toBe(
      "legit collaborative edit"
    );
    // Viewer received the live broadcast from editor
    expect(viewerSent.length).toBe(2);

    room.destroy();
  });
});
