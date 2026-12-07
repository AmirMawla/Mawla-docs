import type { PresenceDTO } from "@/domain/types";
import { prisma } from "@/lib/prisma";
import type { IPresenceRepository } from "@/domain/repositories/presence.repository.interface";
import { mapPresenceToDTO } from "@/infrastructure/persistence/mappers/presence.mapper";
import { PRISMA_USER_SELECT } from "@/infrastructure/persistence/mappers/user.mapper";

export class PrismaPresenceRepository implements IPresenceRepository {
  async upsertHeartbeat(
    documentId: string,
    userId: string,
    now: Date
  ): Promise<void> {
    await prisma.documentPresence.upsert({
      where: {
        documentId_userId: { documentId, userId },
      },
      update: { lastSeenAt: now },
      create: { documentId, userId, lastSeenAt: now },
    });
  }

  async findActiveCollaborators(
    documentId: string,
    since: Date
  ): Promise<PresenceDTO[]> {
    const records = await prisma.documentPresence.findMany({
      where: {
        documentId,
        lastSeenAt: { gte: since },
      },
      orderBy: { lastSeenAt: "desc" },
      include: { user: { select: PRISMA_USER_SELECT } },
    });
    return records.map(mapPresenceToDTO);
  }
}
