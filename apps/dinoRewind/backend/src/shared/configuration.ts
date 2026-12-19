export function corsOrigins(value: string | undefined): string[] | false {
  const origins = (value || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.some((origin) => origin === "*")) {
    throw new Error("CORS_EXPLICIT_ORIGINS_REQUIRED");
  }

  return origins.length ? origins : false;
}
