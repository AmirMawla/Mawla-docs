import type { IHealthRepository } from "@/domain/repositories/health.repository.interface";

export class HealthService {
  constructor(private readonly healthRepo: IHealthRepository) {}

  async check(): Promise<{ ok: boolean }> {
    const ok = await this.healthRepo.ping();
    return { ok };
  }
}
