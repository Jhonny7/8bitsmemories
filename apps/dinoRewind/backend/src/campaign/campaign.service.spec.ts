import { UnauthorizedException } from "@nestjs/common";
import { DataSource, EntityManager } from "typeorm";
import { CampaignService } from "./campaign.service";

describe("CampaignService transaction boundary", () => {
  it("locks the account and merges the latest stored snapshot before writing", async () => {
    const previous = { "1": { classic: { stars: 3, bestRemainingMs: 100, fossils: ["f1"], core: false } } };
    const query = jest.fn().mockResolvedValueOnce([{ progress: previous }]).mockResolvedValueOnce([]);
    const transaction = jest.fn(async (callback: (manager: EntityManager) => Promise<unknown>) =>
      callback({ query } as unknown as EntityManager));
    const service = new CampaignService({ transaction } as unknown as DataSource);

    const result = await service.updateProgress("player-id", {
      "1": { classic: { stars: 1, bestRemainingMs: 500, fossils: ["f2"], core: true } },
    });

    expect(transaction).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]).toEqual([
      "SELECT progress FROM dino_rewind.players WHERE id = $1 FOR UPDATE",
      ["player-id"],
    ]);
    expect(result["1"].classic).toEqual({ stars: 3, bestRemainingMs: 500, fossils: ["f1", "f2"], core: true });
    expect(query.mock.calls[1][1]).toEqual(["player-id", JSON.stringify(result)]);
  });

  it("rejects malformed progress before opening a transaction", async () => {
    const transaction = jest.fn();
    const service = new CampaignService({ transaction } as unknown as DataSource);
    await expect(service.updateProgress("player-id", { "101": {} })).rejects.toThrow("PROGRESS_INVALID");
    expect(transaction).not.toHaveBeenCalled();
  });

  it("cannot recreate an account deleted between authentication and synchronization", async () => {
    const query = jest.fn().mockResolvedValue([]);
    const transaction = jest.fn(async (callback: (manager: EntityManager) => Promise<unknown>) =>
      callback({ query } as unknown as EntityManager));
    const service = new CampaignService({ transaction } as unknown as DataSource);
    await expect(service.updateProgress("deleted", {})).rejects.toThrow(UnauthorizedException);
    expect(query).toHaveBeenCalledTimes(1);
  });
});
