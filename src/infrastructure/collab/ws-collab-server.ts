import type { IncomingMessage, Server as HttpServer } from "node:http";
import type { Duplex } from "node:stream";
import * as encoding from "lib0/encoding";
import * as decoding from "lib0/decoding";
import * as awarenessProtocol from "y-protocols/awareness";
import * as syncProtocol from "y-protocols/sync";
import * as Y from "yjs";
import { WebSocket, WebSocketServer } from "ws";
import { canEdit, canView } from "@/domain/policies/document.policy";
import type { Role } from "@/domain/types";
import { authenticateWsCookie } from "@/infrastructure/collab/ws-auth";
import { PrismaDocumentRepository } from "@/infrastructure/persistence/repositories/prisma-document.repository";
import { PrismaUserRepository } from "@/infrastructure/persistence/repositories/prisma-user.repository";
import {
  registerCollabHub,
  type RealtimeDocControlEvent,
  WS_COLLAB_BASE_PATH,
  WS_MESSAGE_AWARENESS,
  WS_MESSAGE_CONTROL,
  WS_MESSAGE_QUERY_AWARENESS,
  WS_MESSAGE_SYNC,
} from "@/lib/collab-events";

const ROOM_CLEANUP_GRACE_MS = 20_000;
const HEARTBEAT_INTERVAL_MS = 25_000;

export interface CollabConnection {
  ws: WebSocket;
  userId: string;
  role: Role;
  controlledIds: Set<number>;
  isAlive: boolean;
}

export interface CollabRoom {
  documentId: string;
  doc: Y.Doc;
  awareness: awarenessProtocol.Awareness;
  conns: Set<CollabConnection>;
  seeded: boolean;
  seedHolder: CollabConnection | null;
  cleanupTimer: ReturnType<typeof setTimeout> | null;
  destroy: () => void;
}

export function extractDocumentIdFromWsPath(
  url: string | undefined
): string | null {
  if (!url) return null;
  const pathname = url.split("?")[0] ?? "";
  if (!pathname.startsWith(`${WS_COLLAB_BASE_PATH}/`)) {
    return null;
  }
  const rest = pathname.slice(WS_COLLAB_BASE_PATH.length + 1);
  if (!rest || rest.includes("/")) {
    return null;
  }
  try {
    return decodeURIComponent(rest);
  } catch {
    return null;
  }
}

function sendBinary(ws: WebSocket, payload: Uint8Array): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(payload);
  }
}

function encodeControlEvent(event: RealtimeDocControlEvent): Uint8Array {
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, WS_MESSAGE_CONTROL);
  encoding.writeVarString(encoder, JSON.stringify(event));
  return encoding.toUint8Array(encoder);
}

export function createCollabRoom(
  documentId: string,
  onEmptyExpired: (docId: string) => void
): CollabRoom {
  const doc = new Y.Doc();
  doc.gc = true;
  const awareness = new awarenessProtocol.Awareness(doc);
  const conns = new Set<CollabConnection>();

  const handleDocUpdate = (update: Uint8Array, origin: unknown) => {
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, WS_MESSAGE_SYNC);
    syncProtocol.writeUpdate(encoder, update);
    const message = encoding.toUint8Array(encoder);

    for (const conn of conns) {
      if (conn !== origin) {
        sendBinary(conn.ws, message);
      }
    }
  };

  const handleAwarenessUpdate = (
    changes: {
      added: number[];
      updated: number[];
      removed: number[];
    },
    origin: unknown
  ) => {
    const changedClients = [
      ...changes.added,
      ...changes.updated,
      ...changes.removed,
    ];
    if (changedClients.length === 0) return;

    if (origin && typeof origin === "object" && "controlledIds" in origin) {
      const originConn = origin as CollabConnection;
      for (const id of changes.added) originConn.controlledIds.add(id);
      for (const id of changes.updated) originConn.controlledIds.add(id);
      for (const id of changes.removed) originConn.controlledIds.delete(id);
    }

    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, WS_MESSAGE_AWARENESS);
    encoding.writeVarUint8Array(
      encoder,
      awarenessProtocol.encodeAwarenessUpdate(awareness, changedClients)
    );
    const message = encoding.toUint8Array(encoder);

    for (const conn of conns) {
      sendBinary(conn.ws, message);
    }
  };

  doc.on("update", handleDocUpdate);
  awareness.on("update", handleAwarenessUpdate);

  const room: CollabRoom = {
    documentId,
    doc,
    awareness,
    conns,
    seeded: false,
    seedHolder: null,
    cleanupTimer: null,
    destroy: () => {
      if (room.cleanupTimer) {
        clearTimeout(room.cleanupTimer);
        room.cleanupTimer = null;
      }
      doc.off("update", handleDocUpdate);
      awareness.off("update", handleAwarenessUpdate);
      awareness.destroy();
      doc.destroy();
      onEmptyExpired(documentId);
    },
  };

  doc.on("update", () => {
    if (!room.seeded && (doc.getMap("mawlio_meta").get("seeded") === true || doc.getXmlFragment("default").length > 0)) {
      room.seeded = true;
      room.seedHolder = null;
    }
  });

  return room;
}

export function handleClientBinaryMessage(
  room: CollabRoom,
  conn: CollabConnection,
  rawData: Uint8Array
): void {
  const decoder = decoding.createDecoder(rawData);
  const messageType = decoding.readVarUint(decoder);

  if (messageType === WS_MESSAGE_SYNC) {
    // Inspect sync sub-type before applying mutations so VIEWER stays read-only.
    const subDecoder = decoding.createDecoder(rawData);
    decoding.readVarUint(subDecoder);
    const syncMessageType = decoding.readVarUint(subDecoder);
    const isWriteFrame =
      syncMessageType === syncProtocol.messageYjsSyncStep2 ||
      syncMessageType === syncProtocol.messageYjsUpdate;

    if (isWriteFrame && !canEdit(conn.role)) {
      sendBinary(
        conn.ws,
        encodeControlEvent({
          type: "read-only",
          reason: "Viewers cannot modify document content.",
        })
      );
      return;
    }

    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, WS_MESSAGE_SYNC);
    syncProtocol.readSyncMessage(decoder, encoder, room.doc, conn);
    if (encoding.length(encoder) > 1) {
      sendBinary(conn.ws, encoding.toUint8Array(encoder));
    }
    return;
  }

  if (messageType === WS_MESSAGE_AWARENESS) {
    awarenessProtocol.applyAwarenessUpdate(
      room.awareness,
      decoding.readVarUint8Array(decoder),
      conn
    );
    return;
  }

  if (messageType === WS_MESSAGE_QUERY_AWARENESS) {
    const clientIds = Array.from(room.awareness.getStates().keys());
    if (clientIds.length > 0) {
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, WS_MESSAGE_AWARENESS);
      encoding.writeVarUint8Array(
        encoder,
        awarenessProtocol.encodeAwarenessUpdate(room.awareness, clientIds)
      );
      sendBinary(conn.ws, encoding.toUint8Array(encoder));
    }
  }
}

export function attachCollabWebSocketServer(httpServer: HttpServer): () => void {
  const documentRepo = new PrismaDocumentRepository();
  const userRepo = new PrismaUserRepository();
  const rooms = new Map<string, CollabRoom>();

  const wss = new WebSocketServer({ noServer: true });

  const getOrCreateRoom = (documentId: string): CollabRoom => {
    let room = rooms.get(documentId);
    if (room) {
      if (room.cleanupTimer) {
        clearTimeout(room.cleanupTimer);
        room.cleanupTimer = null;
      }
      return room;
    }

    room = createCollabRoom(documentId, (docId) => {
      rooms.delete(docId);
    });
    rooms.set(documentId, room);
    return room;
  };

  const cleanupConnection = (room: CollabRoom, conn: CollabConnection) => {
    if (!room.conns.has(conn)) return;
    room.conns.delete(conn);

    if (room.seedHolder === conn) {
      room.seedHolder = null;
      if (!room.seeded) {
        const nextEditor = Array.from(room.conns).find((c) => canEdit(c.role));
        if (nextEditor) {
          room.seedHolder = nextEditor;
          sendBinary(
            nextEditor.ws,
            encodeControlEvent({
              type: "room-init",
              seeded: false,
              canSeed: true,
            })
          );
        }
      }
    }

    if (conn.controlledIds.size > 0) {
      awarenessProtocol.removeAwarenessStates(
        room.awareness,
        Array.from(conn.controlledIds),
        "disconnect"
      );
      conn.controlledIds.clear();
    }

    if (room.conns.size === 0 && !room.cleanupTimer) {
      room.cleanupTimer = setTimeout(() => {
        if (room.conns.size === 0) {
          room.destroy();
        }
      }, ROOM_CLEANUP_GRACE_MS);
    }
  };

  registerCollabHub({
    broadcastControl: (documentId, event) => {
      const room = rooms.get(documentId);
      if (!room || room.conns.size === 0) return;
      const payload = encodeControlEvent(event);
      for (const conn of room.conns) {
        sendBinary(conn.ws, payload);
      }
    },
    notifyUserRoleChange: (documentId, userId, nextRole) => {
      const room = rooms.get(documentId);
      if (!room) return;
      for (const conn of Array.from(room.conns)) {
        if (conn.userId !== userId) continue;

        if (!nextRole) {
          sendBinary(
            conn.ws,
            encodeControlEvent({
              type: "access-revoked",
              reason: "Your access to this document was revoked.",
            })
          );
          conn.ws.close(4403, "Access revoked");
          cleanupConnection(room, conn);
        } else {
          conn.role = nextRole;
          sendBinary(
            conn.ws,
            encodeControlEvent({
              type: "role-changed",
              role: nextRole,
            })
          );
        }
      }
    },
  });

  const heartbeatInterval = setInterval(() => {
    for (const room of rooms.values()) {
      for (const conn of Array.from(room.conns)) {
        if (!conn.isAlive) {
          conn.ws.terminate();
          cleanupConnection(room, conn);
          continue;
        }
        conn.isAlive = false;
        if (conn.ws.readyState === WebSocket.OPEN) {
          conn.ws.ping();
        }
      }
    }
  }, HEARTBEAT_INTERVAL_MS);

  const rejectUpgrade = (socket: Duplex, statusLine: string) => {
    socket.write(`HTTP/1.1 ${statusLine}\r\nConnection: close\r\n\r\n`);
    socket.destroy();
  };

  const handleUpgrade = async (
    request: IncomingMessage,
    socket: Duplex,
    head: Buffer
  ) => {
    const documentId = extractDocumentIdFromWsPath(request.url);
    if (!documentId) {
      return;
    }

    try {
      const authUser = await authenticateWsCookie(request.headers.cookie);
      if (!authUser) {
        rejectUpgrade(socket, "401 Unauthorized");
        return;
      }

      const [user, access] = await Promise.all([
        userRepo.findById(authUser.userId),
        documentRepo.getUserRole(documentId, authUser.userId),
      ]);

      if (!user) {
        rejectUpgrade(socket, "401 Unauthorized");
        return;
      }
      if (!access.exists) {
        rejectUpgrade(socket, "404 Not Found");
        return;
      }
      if (!access.role || !canView(access.role)) {
        rejectUpgrade(socket, "403 Forbidden");
        return;
      }

      const verifiedRole = access.role;

      wss.handleUpgrade(request, socket, head, (ws) => {
        const room = getOrCreateRoom(documentId);
        const conn: CollabConnection = {
          ws,
          userId: user.id,
          role: verifiedRole,
          controlledIds: new Set<number>(),
          isAlive: true,
        };
        room.conns.add(conn);

        ws.binaryType = "arraybuffer";

        // Send initial SyncStep1
        const syncEncoder = encoding.createEncoder();
        encoding.writeVarUint(syncEncoder, WS_MESSAGE_SYNC);
        syncProtocol.writeSyncStep1(syncEncoder, room.doc);
        sendBinary(ws, encoding.toUint8Array(syncEncoder));

        // Coordinate authoritative one-time document seed across peers
        let canSeed = false;
        if (!room.seeded && !room.seedHolder && canEdit(verifiedRole)) {
          room.seedHolder = conn;
          canSeed = true;
        }
        sendBinary(
          ws,
          encodeControlEvent({
            type: "room-init",
            seeded: room.seeded,
            canSeed,
          })
        );

        // Send existing awareness states immediately
        const activeClients = Array.from(room.awareness.getStates().keys());
        if (activeClients.length > 0) {
          const awEncoder = encoding.createEncoder();
          encoding.writeVarUint(awEncoder, WS_MESSAGE_AWARENESS);
          encoding.writeVarUint8Array(
            awEncoder,
            awarenessProtocol.encodeAwarenessUpdate(room.awareness, activeClients)
          );
          sendBinary(ws, encoding.toUint8Array(awEncoder));
        }

        ws.on("pong", () => {
          conn.isAlive = true;
        });

        ws.on("message", (data) => {
          conn.isAlive = true;
          const bytes =
            data instanceof ArrayBuffer
              ? new Uint8Array(data)
              : Array.isArray(data)
                ? new Uint8Array(Buffer.concat(data))
                : new Uint8Array(data as Buffer);
          handleClientBinaryMessage(room, conn, bytes);
        });

        ws.on("close", () => {
          cleanupConnection(room, conn);
        });

        ws.on("error", () => {
          cleanupConnection(room, conn);
        });
      });
    } catch (err) {
      console.error("[CollabWS] Upgrade authentication failure:", err);
      rejectUpgrade(socket, "500 Internal Server Error");
    }
  };

  httpServer.on("upgrade", (req, socket, head) => {
    if (!req.url?.startsWith(`${WS_COLLAB_BASE_PATH}/`)) {
      // Leave Next.js HMR upgrades (e.g. /_next/webpack-hmr) untouched in dev mode
      return;
    }
    void handleUpgrade(req, socket, head);
  });

  return () => {
    clearInterval(heartbeatInterval);
    for (const room of Array.from(rooms.values())) {
      room.destroy();
    }
    wss.close();
  };
}
