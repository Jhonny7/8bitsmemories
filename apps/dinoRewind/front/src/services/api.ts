import type { CampaignProgress } from "../game/types";
import { validateAccount, validateProgress, type Account } from "../models/profile";

const BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

async function request<T>(path: string, token?: string, body?: unknown, method?: string): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    method: method || (body ? "POST" : "GET"),
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
    cache: "no-store"
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload?.error?.code || "SERVICE_UNAVAILABLE");
  if (!payload || typeof payload !== "object" || !("data" in payload)) throw new Error("SERVICE_UNAVAILABLE");
  return payload.data as T;
}

export const api = {
  async available(alias: string): Promise<boolean> {
    const data = await request<{ valid: boolean; available: boolean }>(`/auth/alias-availability?alias=${encodeURIComponent(alias)}`);
    return data.valid === true && data.available === true;
  },
  async register(alias: string): Promise<Account> {
    const data = await request<{ player: { id: string; alias: string }; token: string }>("/auth/register", undefined, { alias });
    const account = validateAccount({ ...data.player, token: data.token });
    if (!account) throw new Error("SERVICE_UNAVAILABLE");
    return account;
  },
  async restore(token: string): Promise<Account> {
    const data = await request<{ player: { id: string; alias: string } }>("/auth/me", token);
    const account = validateAccount({ ...data.player, token });
    if (!account) throw new Error("TOKEN_INVALID");
    return account;
  },
  async progress(token: string): Promise<CampaignProgress> {
    const data = await request<{ missions: unknown }>("/campaign/progress", token);
    return validateProgress(data.missions);
  },
  async sync(token: string, missions: CampaignProgress): Promise<CampaignProgress> {
    const data = await request<{ missions: unknown }>("/campaign/progress", token, { missions }, "PUT");
    return validateProgress(data.missions);
  },
  async delete(token: string): Promise<void> {
    const data = await request<{ deleted: boolean }>("/auth/account", token, undefined, "DELETE");
    if (data.deleted !== true) throw new Error("SERVICE_UNAVAILABLE");
  }
};
