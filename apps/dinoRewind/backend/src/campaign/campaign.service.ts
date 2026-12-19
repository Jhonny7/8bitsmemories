import { Injectable, UnauthorizedException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { CampaignProgress, mergeProgress, validateProgress } from "./progress";

@Injectable()
export class CampaignService {
  constructor(private readonly dataSource: DataSource) {}

  async getProgress(playerId: string): Promise<CampaignProgress> {
    const rows = await this.dataSource.query<Array<{ progress: CampaignProgress }>>(
      "SELECT progress FROM dino_rewind.players WHERE id = $1",
      [playerId],
    );
    if (!rows[0]) {
      throw new UnauthorizedException("TOKEN_INVALID");
    }
    return validateProgress(rows[0].progress);
  }

  async updateProgress(playerId: string, input: unknown): Promise<CampaignProgress> {
    const incoming = validateProgress(input);

    return this.dataSource.transaction(async (manager) => {
      const rows = await manager.query<Array<{ progress: CampaignProgress }>>(
        "SELECT progress FROM dino_rewind.players WHERE id = $1 FOR UPDATE",
        [playerId],
      );
      if (!rows[0]) {
        throw new UnauthorizedException("TOKEN_INVALID");
      }
      const merged = mergeProgress(rows[0].progress, incoming);
      await manager.query(
        "UPDATE dino_rewind.players SET progress = $2::jsonb, updated_at = NOW() WHERE id = $1",
        [playerId, JSON.stringify(merged)],
      );
      return merged;
    });
  }
}
