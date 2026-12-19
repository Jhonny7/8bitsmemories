import { useEffect, useState } from "react";
import { getHealth } from "../services/api";

export type ApiHealthState = "loading" | "available" | "unavailable";

export function useApiHealth(): ApiHealthState {
  const [state, setState] = useState<ApiHealthState>("loading");

  useEffect(() => {
    const controller = new AbortController();
    void getHealth(controller.signal)
      .then(() => setState("available"))
      .catch(() => {
        if (!controller.signal.aborted) setState("unavailable");
      });

    return () => controller.abort();
  }, []);

  return state;
}
