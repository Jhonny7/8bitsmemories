import settings from "../game/data/temporal-cycle.json";

export type TemporalCycle = { remaining: number; cycle: number };

export function createTemporalCycle(cycle = 1): TemporalCycle {
  return { remaining: settings.durationSeconds, cycle };
}

export function validateTemporalCycle(value: unknown): TemporalCycle {
  const defaults = createTemporalCycle();
  if (!value || typeof value !== "object" || Array.isArray(value)) return defaults;
  const data = value as Record<string, unknown>;
  return {
    remaining: typeof data.remaining === "number" && Number.isFinite(data.remaining)
      ? Math.max(0, Math.min(settings.durationSeconds, data.remaining)) : defaults.remaining,
    cycle: typeof data.cycle === "number" && Number.isSafeInteger(data.cycle) && data.cycle >= 1
      ? data.cycle : defaults.cycle,
  };
}

export function updateTemporalCycle(cycle: TemporalCycle, remaining: number): TemporalCycle {
  if (!Number.isFinite(remaining) || remaining >= cycle.remaining) return cycle;
  return { ...cycle, remaining: Math.max(0, remaining) };
}

export function rewindTemporalCycle(cycle: TemporalCycle): TemporalCycle {
  return cycle.remaining > 0 ? cycle : createTemporalCycle(Math.min(Number.MAX_SAFE_INTEGER, cycle.cycle + 1));
}

export function formatCycleTime(remaining: number): string {
  const seconds = Math.max(0, Math.ceil(Number.isFinite(remaining) ? remaining : 0));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
