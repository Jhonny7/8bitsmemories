import { ConflictException } from "@nestjs/common";
import { createHash } from "node:crypto";
import { DataSource } from "typeorm";
import { normalizeAlias } from "./alias";
import { AuthService } from "./auth.service";

describe("alias and bearer identity", () => {
  it.each([null, {}, "ab", "alias with spaces", "ééé", "a".repeat(21)])("rejects invalid aliases %#", (input) => {
    expect(normalizeAlias(input)).toBeNull();
  });

  it("trims aliases without changing their displayed spelling", () => {
    expect(normalizeAlias("  Chrono_01  ")).toBe("Chrono_01");
  });

  it("stores only a hash and returns a token exactly once at registration", async () => {
    const query = jest.fn().mockResolvedValue([{ id: "player-id", alias: "Chrono" }]);
    const service = new AuthService({ query } as unknown as DataSource);
    const response = await service.register({ alias: "Chrono" });
    expect(response.token).toMatch(/^[a-f0-9]{64}$/);
    expect(query.mock.calls[0][1][2]).toBe(createHash("sha256").update(response.token).digest("hex"));
    expect(query.mock.calls[0][1]).not.toContain(response.token);
    expect(response.player).toEqual({ id: "player-id", alias: "Chrono" });
  });

  it("reports a racing database uniqueness violation as an alias conflict", async () => {
    const query = jest.fn().mockRejectedValue({ code: "23505" });
    const service = new AuthService({ query } as unknown as DataSource);
    await expect(service.register({ alias: "Chrono" })).rejects.toThrow(ConflictException);
  });

  it("rejects a malformed bearer token without querying storage", async () => {
    const query = jest.fn();
    const service = new AuthService({ query } as unknown as DataSource);
    await expect(service.verify("invalid")).rejects.toThrow("TOKEN_INVALID");
    expect(query).not.toHaveBeenCalled();
  });
});
