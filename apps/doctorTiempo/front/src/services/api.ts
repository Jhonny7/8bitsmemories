const apiUrl = (import.meta.env.VITE_API_URL || "http://localhost:8120/api").replace(/\/$/, "");

export interface HealthResponse {
  status: "ok";
  service: string;
}

export async function getHealth(signal: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${apiUrl}/health`, { signal, headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("API request failed");

  const payload: unknown = await response.json();
  if (
    !payload ||
    typeof payload !== "object" ||
    !("status" in payload) ||
    payload.status !== "ok" ||
    !("service" in payload) ||
    typeof payload.service !== "string"
  ) {
    throw new Error("Invalid API response");
  }

  return payload as HealthResponse;
}
