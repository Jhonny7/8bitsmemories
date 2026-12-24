import type { PlayerProfile, Preferences, Ranking, RankingQuery, Session } from "../models/domain";
import type { UpgradeStat } from "../../../shared";

export const API_URL = String(import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

async function request<T>(path: string, token?: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_URL}${path}`, { ...init, headers, signal: init.signal || AbortSignal.timeout(12000) });
  const body = await response.json().catch(() => null) as { data?: T; error?: { code?: string }; message?: string } | null;
  if (!response.ok) throw new ApiError(body?.error?.code || body?.message || "REQUEST_FAILED");
  return (body?.data ?? body) as T;
}

export const api = {
  available: (alias: string, signal?: AbortSignal) => request<{ valid: boolean; available: boolean }>(`/auth/alias-availability?alias=${encodeURIComponent(alias)}`, undefined, { signal }),
  anonymous: (uuid: string, username: string, language: string) => request<Session>("/auth/anonymous", undefined, { method: "POST", body: JSON.stringify({ uuid, username, language }) }),
  me: (token: string) => request<Session["player"]>("/auth/me", token),
  profile: (token: string) => request<PlayerProfile>("/profile", token),
  settings: (token: string, settings: Preferences) => request<PlayerProfile>("/profile/settings", token, { method: "PATCH", body: JSON.stringify(settings) }),
  remove: (token: string) => request<{ deleted: boolean }>("/auth/account", token, { method: "DELETE" }),
  ranking: (query: RankingQuery, token?: string) => {
    const params = new URLSearchParams({ kind: query.kind, period: query.period, page: String(query.page) });
    if (query.scenarioId) params.set("scenarioId", query.scenarioId);
    if (query.birdId) params.set("birdId", query.birdId);
    return request<Ranking>(`/ranking?${params}`, token);
  },
  rewardIntent: (token: string, birdId: string, stat: UpgradeStat) => request<{ id?: string; intentId?: string; mode?: string; customData?: string; available?: boolean; adUnitId?: string }>("/rewards/intents", token, { method: "POST", body: JSON.stringify({ birdId, stat }) }),
  rewardConfig: (token: string) => request<{ mode: "test" | "admob" | "unavailable"; available: boolean; adUnitId?: string }>("/rewards/config", token),
  rewardTest: (token: string, intentId: string) => request<PlayerProfile>("/rewards/test-complete", token, { method: "POST", body: JSON.stringify({ intentId }) })
};
