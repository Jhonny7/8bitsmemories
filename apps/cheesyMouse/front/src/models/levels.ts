import type { CatalogEntry, Level } from "../../../shared/types";
import { validateLevel } from "../../../shared/validation";

const base = import.meta.env.BASE_URL;
const cache = new Map<number, Level>();

export async function loadCatalog(): Promise<CatalogEntry[]> {
  const response = await fetch(`${base}levels/index.json`);
  if (!response.ok) throw new Error("load");
  const value: unknown = await response.json();
  if (!Array.isArray(value) || !value.length || value.length > 10000)
    throw new Error("catalog");
  const ids = new Set<number>();
  for (const entry of value) {
    if (
      !entry ||
      !Number.isInteger(entry.id) ||
      entry.id < 1 ||
      ids.has(entry.id) ||
      !Number.isInteger(entry.world) ||
      entry.world < 1 ||
      entry.world > 6 ||
      typeof entry.nameKey !== "string" ||
      typeof entry.descriptionKey !== "string" ||
      typeof entry.file !== "string" ||
      !/^[a-zA-Z0-9_-]+\.json$/.test(entry.file)
    )
      throw new Error("catalog");
    ids.add(entry.id);
  }
  return value as CatalogEntry[];
}

export async function loadLevel(entry: CatalogEntry): Promise<Level> {
  const cached = cache.get(entry.id);
  if (cached) return structuredClone(cached);
  const response = await fetch(`${base}levels/${entry.file}`);
  if (!response.ok) throw new Error("load");
  const validation = validateLevel(await response.json());
  if (
    !validation.ok ||
    validation.level.id !== entry.id ||
    validation.level.world !== entry.world
  )
    throw new Error("invalid");
  cache.set(entry.id, validation.level);
  return structuredClone(validation.level);
}
