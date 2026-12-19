export function normalizeAlias(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const alias = value.trim();
  return /^[A-Za-z0-9_.-]{3,20}$/.test(alias) ? alias : null;
}
