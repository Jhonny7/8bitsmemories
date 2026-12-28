import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { validateLevel } from "../../shared/validation";
import { solve } from "../../shared/solver";
import { initialState, move } from "../../shared/engine";
import type { CatalogEntry, Direction } from "../../shared/types";

const directory = resolve("public/levels");
const catalog: CatalogEntry[] = JSON.parse(
  await readFile(resolve(directory, "index.json"), "utf8"),
);
const solutions: Record<
  number,
  { solution: Direction[]; optimalMoves: number; explored: number }
> = {};
const ids = new Set<number>();
const certify = process.argv.includes("--certify");
let failed = false;

for (const entry of catalog) {
  const path = resolve(directory, entry.file);
  const input = JSON.parse(await readFile(path, "utf8"));
  const validation = validateLevel(input);
  if (!validation.ok || ids.has(entry.id) || input.id !== entry.id) {
    console.error(entry.id, validation.ok ? "catalog" : validation.issues);
    failed = true;
    continue;
  }
  ids.add(entry.id);
  const level = validation.level;
  const result = solve(level, { maxMs: 25000, maxStates: 180000 });
  if (result.status !== "solved") {
    console.error(entry.id, result.status, result.explored, result.elapsedMs);
    failed = true;
    continue;
  }
  let state = initialState(level);
  for (const direction of result.solution)
    state = move(level, state, direction).state;
  if (state.status !== "won" || state.moves !== result.steps)
    throw new Error(`Replay failed: ${entry.id}`);
  if (certify) {
    level.scoring = {
      optimalMoves: result.steps!,
      twoStarMoves: Math.ceil(result.steps! * 1.45),
    };
    await writeFile(path, JSON.stringify(level, null, 2) + "\n");
  } else if (level.scoring.optimalMoves !== result.steps) {
    console.error(entry.id, "scoring mismatch");
    failed = true;
  }
  solutions[entry.id] = {
    solution: result.solution,
    optimalMoves: result.steps!,
    explored: result.explored,
  };
  console.log(
    `${entry.id}: ${result.steps} steps (${result.solution.length} inputs); ${result.explored} states; ${result.elapsedMs} ms; replay won`,
  );
}

if (failed) process.exitCode = 1;
else if (certify)
  await writeFile(
    resolve(directory, "solutions.json"),
    JSON.stringify(solutions, null, 2) + "\n",
  );
