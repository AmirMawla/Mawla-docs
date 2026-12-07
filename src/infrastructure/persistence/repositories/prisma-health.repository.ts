import type { IHealthRepository } from "@/domain/repositories/health.repository.interface";
import { prisma } from "@/lib/prisma";

export class PrismaHealthRepository implements IHealthRepository {
  async ping(): Promise<boolean> {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
