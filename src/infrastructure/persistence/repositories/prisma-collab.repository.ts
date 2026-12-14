import * as Y from "yjs";
import type {
  CollabSyncRepoInput,
  ICollabRepository,
} from "@/domain/repositories/collab.repository.interface";
import type { CollabSyncResultDTO } from "@/domain/types";
import { NotFoundError } from "@/domain/errors/app.errors";
import { mapPresenceToDTO } from "@/infrastructure/persistence/mappers/presence.mapper";
import { PRISMA_USER_SELECT } from "@/infrastructure/persistence/mappers/user.mapper";
import { prisma } from "@/lib/prisma";

const PRESENCE_WINDOW_MS = 15_000;
const STALE_AWARENESS_CLEANUP_MS = 35_000;
const SEED_LEASE_MS = 5_000;
const EXTERNAL_DOC_STALENESS_MS = 10_000;
const COMPACT_DELTA_THRESHOLD = 60;

function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "P2002"
  );
}

function decodeBase64(value: string): Uint8Array {
  return Uint8Array.from(Buffer.from(value, "base64"));
}

function encodeBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64");
}

export class PrismaCollabRepository implements ICollabRepository {
  async sync(input: CollabSyncRepoInput): Promise<CollabSyncResultDTO> {
    const {
      documentId,
      userId,
      effectiveRole,
      canEdit,
      clientId,
      epoch: clientEpoch,
      sinceSeq,
      updateBase64,
      awarenessBase64,
      isSeed,
      now,
    } = input;

    const activeSince = new Date(now.getTime() - PRESENCE_WINDOW_MS);
    const pruneBefore = new Date(now.getTime() - STALE_AWARENESS_CLEANUP_MS);

    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      select: { id: true, title: true, updatedAt: true },
    });

    if (!doc) {
      throw new NotFoundError("Document not found");
    }

    // Best-effort cleanup of stale awareness rows and presence upsert
    await Promise.all([
      prisma.documentCollabAwareness.deleteMany({
        where: { documentId, updatedAt: { lt: pruneBefore } },
      }),
      prisma.documentPresence.upsert({
        where: { documentId_userId: { documentId, userId } },
        update: { lastSeenAt: now },
        create: { documentId, userId, lastSeenAt: now },
      }),
      awarenessBase64
        ? prisma.documentCollabAwareness.upsert({
            where: { documentId_clientId: { documentId, clientId } },
            update: { userId, awarenessBase64, updatedAt: now },
            create: { documentId, userId, clientId, awarenessBase64, updatedAt: now },
          })
        : Promise.resolve(),
    ]);

    let snapshot = await prisma.documentCollabSnapshot.findUnique({
      where: { documentId },
    });

    // Ensure snapshot record exists atomically
    if (!snapshot) {
      const leaseUntil = canEdit
        ? new Date(now.getTime() + SEED_LEASE_MS)
        : null;
      try {
        snapshot = await prisma.documentCollabSnapshot.create({
          data: {
            documentId,
            epoch: 1,
            seeded: false,
            seedClientId: canEdit ? clientId : null,
            seedLeaseUntil: leaseUntil,
            stateBase64: "",
            compactedSeq: 0,
          },
        });
      } catch (err) {
        if (!isUniqueConstraintError(err)) {
          throw err;
        }
        snapshot = await prisma.documentCollabSnapshot.findUnique({
          where: { documentId },
        });
      }
    }

    if (!snapshot) {
      throw new Error("Failed to initialize document collaboration snapshot");
    }

    // If zero remote peers are active and the document was updated externally
    // (e.g., local WS or API write while HTTP room was idle), reset HTTP snapshot cleanly.
    const remoteActiveCount = await prisma.documentCollabAwareness.count({
      where: {
        documentId,
        clientId: { not: clientId },
        updatedAt: { gte: activeSince },
      },
    });

    if (
      snapshot.seeded &&
      remoteActiveCount === 0 &&
      clientEpoch === 0 &&
      doc.updatedAt.getTime() - snapshot.updatedAt.getTime() >
        EXTERNAL_DOC_STALENESS_MS
    ) {
      snapshot = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${documentId}))`;
        const fresh = await tx.documentCollabSnapshot.findUnique({
          where: { documentId },
        });
        if (!fresh) return fresh;
        await tx.documentCollabUpdate.deleteMany({ where: { documentId } });
        return tx.documentCollabSnapshot.update({
          where: { documentId },
          data: {
            epoch: fresh.epoch + 1,
            seeded: false,
            seedClientId: canEdit ? clientId : null,
            seedLeaseUntil: canEdit
              ? new Date(now.getTime() + SEED_LEASE_MS)
              : null,
            stateBase64: "",
            compactedSeq: 0,
          },
        });
      });

      if (!snapshot) {
        throw new Error("Failed to refresh stale collaboration snapshot");
      }
    }

    let canSeed = false;

    if (!snapshot.seeded) {
      if (canEdit && isSeed && updateBase64) {
        const seededSnap = await prisma.$transaction(async (tx) => {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${documentId}))`;
          const cur = await tx.documentCollabSnapshot.findUnique({
            where: { documentId },
          });
          if (!cur || cur.seeded) {
            return cur;
          }
          const leaseExpired =
            !cur.seedLeaseUntil || cur.seedLeaseUntil.getTime() < now.getTime();
          if (cur.seedClientId && cur.seedClientId !== clientId && !leaseExpired) {
            return cur;
          }
          await tx.documentCollabUpdate.create({
            data: {
              documentId,
              actorId: userId,
              clientId,
              epoch: cur.epoch,
              updateBase64,
            },
          });
          return tx.documentCollabSnapshot.update({
            where: { documentId },
            data: {
              seeded: true,
              seedClientId: clientId,
              seedLeaseUntil: null,
            },
          });
        });

        if (seededSnap) {
          snapshot = seededSnap;
        }
      } else if (canEdit) {
        const leaseExpired =
          !snapshot.seedLeaseUntil ||
          snapshot.seedLeaseUntil.getTime() < now.getTime();
        if (
          !snapshot.seedClientId ||
          snapshot.seedClientId === clientId ||
          leaseExpired
        ) {
          snapshot = await prisma.documentCollabSnapshot.update({
            where: { documentId },
            data: {
              seedClientId: clientId,
              seedLeaseUntil: new Date(now.getTime() + SEED_LEASE_MS),
            },
          });
          canSeed = !snapshot.seeded && snapshot.seedClientId === clientId;
        }
      }
    } else if (
      canEdit &&
      !isSeed &&
      updateBase64 &&
      updateBase64.length > 0 &&
      (clientEpoch === 0 || clientEpoch === snapshot.epoch)
    ) {
      await prisma.$transaction([
        prisma.documentCollabUpdate.create({
          data: {
            documentId,
            actorId: userId,
            clientId,
            epoch: snapshot.epoch,
            updateBase64,
          },
        }),
        prisma.documentCollabSnapshot.update({
          where: { documentId },
          data: { updatedAt: now },
        }),
      ]);
    }

    const epochChanged = clientEpoch !== 0 && clientEpoch !== snapshot.epoch;
    const needsFullSnapshot =
      epochChanged || sinceSeq < snapshot.compactedSeq || sinceSeq === 0;
    const effectiveSinceSeq = needsFullSnapshot
      ? snapshot.compactedSeq
      : sinceSeq;

    const [rawUpdates, rawAwareness, rawPresence] = await Promise.all([
      prisma.documentCollabUpdate.findMany({
        where: {
          documentId,
          epoch: snapshot.epoch,
          seq: { gt: effectiveSinceSeq },
        },
        orderBy: { seq: "asc" },
        select: {
          seq: true,
          clientId: true,
          actorId: true,
          updateBase64: true,
        },
      }),
      prisma.documentCollabAwareness.findMany({
        where: {
          documentId,
          clientId: { not: clientId },
          updatedAt: { gte: activeSince },
        },
        select: {
          userId: true,
          clientId: true,
          awarenessBase64: true,
        },
      }),
      prisma.documentPresence.findMany({
        where: {
          documentId,
          lastSeenAt: { gte: activeSince },
        },
        orderBy: { lastSeenAt: "desc" },
        include: { user: { select: PRISMA_USER_SELECT } },
      }),
    ]);

    const latestSeq =
      rawUpdates.length > 0
        ? rawUpdates[rawUpdates.length - 1]!.seq
        : Math.max(effectiveSinceSeq, snapshot.compactedSeq);

    // Compact deltas asynchronously/safely when backlog grows large
    if (snapshot.seeded && rawUpdates.length >= COMPACT_DELTA_THRESHOLD && effectiveSinceSeq === snapshot.compactedSeq) {
      await this.compactDeltas(documentId, snapshot.epoch);
    }

    const updatesForClient = needsFullSnapshot
      ? rawUpdates
      : rawUpdates.filter((u) => u.clientId !== clientId);

    return {
      epoch: snapshot.epoch,
      seeded: snapshot.seeded,
      canSeed,
      latestSeq,
      compactedSeq: snapshot.compactedSeq,
      snapshotBase64:
        needsFullSnapshot && snapshot.stateBase64 ? snapshot.stateBase64 : null,
      updates: updatesForClient,
      awareness: rawAwareness,
      collaborators: rawPresence.map(mapPresenceToDTO),
      effectiveRole,
      title: doc.title,
      updatedAt: doc.updatedAt,
    };
  }

  private async compactDeltas(documentId: string, epoch: number): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${documentId}))`;

      const snap = await tx.documentCollabSnapshot.findUnique({
        where: { documentId },
      });
      if (!snap || snap.epoch !== epoch || !snap.seeded) return;

      const deltas = await tx.documentCollabUpdate.findMany({
        where: { documentId, epoch },
        orderBy: { seq: "asc" },
        select: { seq: true, updateBase64: true },
      });
      if (deltas.length < COMPACT_DELTA_THRESHOLD) return;

      const binaryParts: Uint8Array[] = [];
      if (snap.stateBase64) {
        binaryParts.push(decodeBase64(snap.stateBase64));
      }
      for (const delta of deltas) {
        binaryParts.push(decodeBase64(delta.updateBase64));
      }

      const merged = Y.mergeUpdates(binaryParts);
      const maxSeq = deltas[deltas.length - 1]!.seq;

      await tx.documentCollabSnapshot.update({
        where: { documentId },
        data: {
          stateBase64: encodeBase64(merged),
          compactedSeq: maxSeq,
        },
      });
      await tx.documentCollabUpdate.deleteMany({
        where: {
          documentId,
          epoch,
          seq: { lte: maxSeq },
        },
      });
    });
  }

  async removeClientPresenceAndAwareness(
    documentId: string,
    userId: string,
    clientId?: string
  ): Promise<void> {
    if (clientId) {
      await prisma.documentCollabAwareness.deleteMany({
        where: { documentId, userId, clientId },
      });
    } else {
      await prisma.documentCollabAwareness.deleteMany({
        where: { documentId, userId },
      });
    }

    const remainingForUser = await prisma.documentCollabAwareness.count({
      where: { documentId, userId },
    });

    if (remainingForUser === 0) {
      await prisma.documentPresence.deleteMany({
        where: { documentId, userId },
      });
    }
  }

  async resetEpoch(documentId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${documentId}))`;
      await tx.documentCollabUpdate.deleteMany({ where: { documentId } });
      const existing = await tx.documentCollabSnapshot.findUnique({
        where: { documentId },
      });
      if (existing) {
        await tx.documentCollabSnapshot.update({
          where: { documentId },
          data: {
            epoch: existing.epoch + 1,
            seeded: false,
            seedClientId: null,
            seedLeaseUntil: null,
            stateBase64: "",
            compactedSeq: 0,
          },
        });
      }
    });
  }
}
