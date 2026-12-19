import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { DataSource } from "typeorm";
import { normalizeAlias } from "./alias";

export type AuthPlayer = {
  id: string;
  alias: string;
};

@Injectable()
export class AuthService {
  constructor(private readonly dataSource: DataSource) {}

  async aliasAvailability(input: unknown): Promise<{ valid: boolean; available: boolean }> {
    const alias = normalizeAlias(input);
    if (!alias) {
      return { valid: false, available: false };
    }

    const rows = await this.dataSource.query<Array<{ exists: boolean }>>(
      `SELECT EXISTS (
        SELECT 1 FROM dino_rewind.players WHERE LOWER(alias) = LOWER($1)
      ) AS exists`,
      [alias],
    );
    return { valid: true, available: !rows[0].exists };
  }

  async register(input: { alias: string }): Promise<{ player: AuthPlayer; token: string }> {
    const alias = normalizeAlias(input.alias);
    if (!alias) {
      throw new BadRequestException("ALIAS_INVALID");
    }

    const token = randomBytes(32).toString("hex");

    try {
      const rows = await this.dataSource.query<AuthPlayer[]>(
        `INSERT INTO dino_rewind.players (id, alias, token_hash)
         VALUES ($1, $2, $3)
         RETURNING id, alias`,
        [randomUUID(), alias, this.hash(token)],
      );
      return { player: rows[0], token };
    } catch (cause: unknown) {
      if (typeof cause === "object" && cause !== null && "code" in cause && cause.code === "23505") {
        throw new ConflictException("ALIAS_ALREADY_EXISTS");
      }
      throw cause;
    }
  }

  async verify(token: string): Promise<AuthPlayer> {
    if (!/^[a-f0-9]{64}$/.test(token)) {
      throw new UnauthorizedException("TOKEN_INVALID");
    }

    const rows = await this.dataSource.query<AuthPlayer[]>(
      `SELECT id, alias FROM dino_rewind.players WHERE token_hash = $1`,
      [this.hash(token)],
    );
    if (!rows[0]) {
      throw new UnauthorizedException("TOKEN_INVALID");
    }
    return rows[0];
  }

  async deleteAccount(player: AuthPlayer): Promise<{ deleted: true }> {
    await this.dataSource.query("DELETE FROM dino_rewind.players WHERE id = $1", [player.id]);
    return { deleted: true };
  }

  private hash(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }
}
