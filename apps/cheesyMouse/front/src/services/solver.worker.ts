import { solve } from "../../../shared/solver";
import { validateLevel } from "../../../shared/validation";

self.onmessage = (event) => {
  const validation = validateLevel(event.data);
  if (!validation.ok) {
    self.postMessage({ error: validation.issues });
    return;
  }
  self.postMessage(
    solve(validation.level, { maxStates: 150000, maxMs: 12000 }),
  );
};
