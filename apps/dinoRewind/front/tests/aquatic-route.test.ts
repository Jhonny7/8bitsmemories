import assert from "node:assert/strict";
import test from "node:test";
import { MISSIONS } from "../src/game/catalog";
import { Simulation } from "../src/game/simulation";
import routes from "./fixtures/aquatic-routes.json";

test("sealed aquatic routes can reach every air station without exhausting their configured oxygen", (context) => {
  for (const difficulty of ["adventure", "classic", "expert"] as const) {
    for (const mission of MISSIONS.slice(0, 5)) {
      const route = (routes as Record<string, Array<{ x: number; y: number; air: boolean; hold?: number }>>)[String(mission.id)];
      const simulation = new Simulation({ ...mission, enemies: [], hazards: [], boss: null, switches: [], mechanisms: [] }, difficulty);
      let index = 0;
      let hold = 0;
      let minimumOxygen = simulation.oxygen;
      let previousJump = false;
      for (let frame = 0; frame < 420 * 60 && simulation.phase === "playing" && index < route.length; frame++) {
        const target = route[index];
        const player = simulation.player;
        const dx = target.x - player.x;
        const dy = target.y - player.y;
        const reached = Math.abs(dx) < 5 && Math.abs(dy) < 12;
        if (reached) {
          if (!target.air || simulation.oxygen >= simulation.maxOxygen - 0.2) {
            index++;
            hold = 0;
            continue;
          }
          hold++;
        }
        const currentX = mission.waters[0].currentX;
        const desiredVelocity = Math.max(-115, Math.min(115, dx * 5 - currentX));
        simulation.command({ type: "axis", value: desiredVelocity / 115 });
        simulation.command({ type: "vertical", value: dy > 18 ? 1 : 0 });
        const predictedY = player.y + player.vy * 0.16;
        const jump = target.y < 220 && predictedY > target.y + 3 && !previousJump;
        simulation.command({ type: "jump", active: jump });
        previousJump = jump;
        simulation.advance(1 / 60);
        minimumOxygen = Math.min(minimumOxygen, simulation.oxygen);
        assert.ok(simulation.oxygen > 0, `${mission.id}: oxygen exhausted before waypoint ${index} at ${player.x.toFixed(1)},${player.y.toFixed(1)}`);
        assert.ok(hold < 6 * 60, `${mission.id}: cannot breathe at station ${index}`);
      }
      assert.equal(simulation.phase, "won", `${mission.id}: stopped at waypoint ${index}, player ${JSON.stringify(simulation.player)}, oxygen ${simulation.oxygen}, time ${simulation.elapsed}, target ${JSON.stringify(route[index])}`);
      assert.ok(minimumOxygen < simulation.maxOxygen * 0.65, `${mission.id}: oxygen route is too forgiving`);
      assert.ok(simulation.elapsed >= 210, `${mission.id}: traversed route too quickly`);
      context.diagnostic(`${difficulty}/${mission.worldKey}: ${simulation.elapsed.toFixed(1)}s, minimum oxygen ${minimumOxygen.toFixed(2)}s`);
    }
  }
});
