# Shared game domain

The authoritative simulation, serializable contracts and JSON catalogs have no browser, React, Phaser or database dependency. Nest owns competitive state. Practice uses the same engine locally and never submits results to a ranking.

createMatch(seed, scenarioId, players) accepts one or two distinct players. applyInput(state, playerId, input) accepts monotonic sequence numbers and actions flap, eat, plop or move. Only move carries a finite horizontal value between -1 and 1. Flap controls height; joystick movement never applies vertical force.

stepMatch accumulates fixed 20 ms ticks from real elapsed time. There is a 3,000 ms countdown and exactly 50,000 ms of gameplay. finishMatch determines the winner by distinct valid NPC hits only, handles ties and forfeit, removes remaining projectiles and locks input. snapshot returns detached JSON and excludes simulation scheduling internals.

The stage is static at 960 by 540 logical pixels, with ground y=460. Feeders stay seated at x=145 and x=815. Every 3,000 ms each feeder throws four seeds from hand height. Seeds follow a physical arc, settle on the ground and expire after ten seconds. They never hover or auto-collect. An explicit eat action, within range of grounded seeds, awards digestive energy and respects a 240 ms cooldown. Food remains independently available once per player for equal opportunities.

A plop consumes exactly 100 energy and respects a 450 ms cooldown. It starts at the tail, based on facing direction, and falls vertically with constant X, even with wind. One NPC can score only once for the first valid projectile; feeders and previously hit people never score. Landing is safe so players can peck. Static obstacles cause a temporary stun, never elimination.

Eleven pedestrian designs move in both directions at scenario-dependent speeds, with a cap on active population. Scenarios change wind, pedestrians, obstacles, weather, regional feeding women, trees and art. All eight upgrade stats are bounded to five levels and captured before a match starts. Bird species retain different size, gravity, speed, digestion and handling.

Phaser only renders snapshots, using pooled sprites, interpolation, stationary foreground/background and central atlas registration. Bird flap has eight raster frames per species; state poses and transforms supply the other actions. NPC walk/cycle loops have eight frames; feeder hand frames follow the authoritative three-second clock. Frames use actual atlas dimensions rather than assuming 128 px cells.

From front/: npm test. Fifteen tests cover duration, deterministic ticks, input validation, explicit ground eating, seed timing/settling, static world, bounded movement, vertical tail projectiles, first-hit ownership, feeder/duplicate exclusion, results, forfeit, nonlethal collisions, all ten birds/scenarios and upgrades.
