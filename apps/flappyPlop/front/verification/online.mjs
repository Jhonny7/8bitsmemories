import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { io } from "socket.io-client";

const origin = process.env.FLAPPY_TEST_ORIGIN || "http://127.0.0.1:8115";
const sockets = [];

async function request(path, token, body, method = body ? "POST" : "GET") {
  const response = await fetch(origin + "/api" + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const payload = await response.json();
  assert.ok(response.ok, path + ": " + JSON.stringify(payload));
  return payload.data;
}

function once(socket, name, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(name, accept);
      reject(new Error("Timed out waiting for " + name));
    }, timeout);
    function accept(value) {
      clearTimeout(timer);
      resolve(value);
    }
    socket.once(name, accept);
  });
}

function emit(socket, event, data = {}) {
  return new Promise((resolve, reject) => {
    socket.timeout(12000).emit(event, data, (error, response) => {
      if (error) reject(error);
      else if (!response?.ok) reject(new Error(response?.error?.code || "ACK_INVALID"));
      else resolve(response.data);
    });
  });
}

async function connect(session) {
  const socket = io(origin, { auth: { token: session.token }, transports: ["websocket"], autoConnect: false });
  sockets.push(socket);
  const ready = once(socket, "connect");
  socket.connect();
  await ready;
  return socket;
}

function controller(socket, playerId, aggressive) {
  let sequence = 0;
  let lastFlap = -10000;
  const frames = new Map();
  let largestCharge = 0;
  let lastShots = 0;
  let inputCount = 0;
  const handle = (state) => {
    frames.set(state.timeMs, JSON.stringify(state));
    const player = state.players.find((candidate) => candidate.id === playerId);
    if (!player || state.phase !== "playing") return;
    sequence = Math.max(sequence, player.lastSeq);
    largestCharge = Math.max(largestCharge, player.energy);
    lastShots = Math.max(lastShots, player.shots);
    const food = state.food.filter((entry) => entry.grounded && !entry.takenBy.includes(player.id)).sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x))[0];
    const needsFood = player.energy < 100;
    const target = state.npcs.filter((npc) => !npc.feeder && !npc.hitBy).sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x))[0];
    const dropTime = Math.max(0.1, (-80 + Math.sqrt(6400 + 1300 * Math.max(0, 410 - player.y))) / 650);
    const desiredX = needsFood ? (food?.x ?? (player.x < 480 ? 215 : 745)) - player.facing * 12 : (target ? target.x + target.vx * dropTime + player.facing * 13 : player.x);
    const errorX = desiredX - player.x;
    const move = Math.abs(errorX) < 8 ? 0 : Math.max(-1, Math.min(1, errorX / 55));
    if (Math.abs(move - player.moveX) > 0.12) {
      socket.emit("match:input", { seq: ++sequence, action: "move", value: move });
      inputCount++;
    }
    if (needsFood) {
      if (food && player.y >= 430 && state.timeMs - player.lastEatAt >= 260) {
        socket.emit("match:input", { seq: ++sequence, action: "eat" });
        inputCount++;
      }
      return;
    }
    if (player.y > 290 && player.vy > -50 && state.timeMs - lastFlap > 180) {
      socket.emit("match:input", { seq: ++sequence, action: "flap" });
      lastFlap = state.timeMs;
      inputCount++;
    }
    const aligned = target && Math.abs((player.x - player.facing * 13) - (target.x + target.vx * dropTime)) < 27;
    if (player.y < 375 && (aligned || aggressive)) {
      socket.emit("match:input", { seq: ++sequence, action: "plop" });
      inputCount++;
    }
  };
  socket.on("match:snapshot", handle);
  return {
    frames,
    stats: () => ({ largestCharge, lastShots, inputCount }),
    stop: () => socket.off("match:snapshot", handle)
  };
}

try {
  const health = await request("/health");
  assert.equal(health.testMode, true, "Verification must only run against the isolated in-memory test server");
  const suffix = randomUUID().replaceAll("-", "").slice(0, 7);
  const a = await request("/auth/anonymous", undefined, { uuid: randomUUID(), username: "QA_A_" + suffix, language: "en" });
  const b = await request("/auth/anonymous", undefined, { uuid: randomUUID(), username: "QA_B_" + suffix, language: "es" });
  assert.notEqual(a.player.id, b.player.id);
  const sa = await connect(a);
  const sb = await connect(b);
  const firstA = once(sa, "match:found");
  const firstB = once(sb, "match:found");
  const room = await emit(sa, "room:create", { birdId: "pigeon", scenarioId: "mexico" });
  assert.ok(room.code);
  await emit(sb, "room:join", { code: room.code, birdId: "pigeon" });
  const [foundA, foundB] = await Promise.all([firstA, firstB]);
  assert.equal(foundA.matchId, foundB.matchId);
  assert.equal(foundA.snapshot.seed, foundB.snapshot.seed);
  assert.equal(foundA.snapshot.phase, "countdown");
  assert.deepEqual(foundA.snapshot.npcs, foundB.snapshot.npcs);
  const ca = controller(sa, a.player.id, false);
  const cb = controller(sb, b.player.id, true);
  const endA = once(sa, "match:result", 65000);
  const endB = once(sb, "match:result", 65000);
  const started = Date.now();
  const [resultA, resultB] = await Promise.all([endA, endB]);
  const elapsed = Date.now() - started;
  ca.stop();
  cb.stop();
  assert.ok(elapsed >= 52000 && elapsed < 61000, "Real wall clock must include 3 s countdown and 50 s play");
  assert.deepEqual(resultA, resultB);
  assert.equal(resultA.matchId, foundA.matchId);
  const common = [...ca.frames.keys()].filter((time) => cb.frames.has(time));
  assert.ok(common.length > 200, "Both clients must receive a substantial shared snapshot history");
  for (const time of common) assert.equal(ca.frames.get(time), cb.frames.get(time), "Shared server state differs at " + time);
  const final = resultA.players;
  const winner = final[0].score === final[1].score ? null : [...final].sort((left, right) => right.score - left.score)[0].playerId;
  assert.equal(resultA.winnerId, winner);
  assert.ok(ca.stats().inputCount > 5 && cb.stats().inputCount > 5);
  assert.ok(ca.stats().largestCharge >= 100 || cb.stats().largestCharge >= 100, "Food must make a real charge available");
  assert.ok(final.some((player) => player.shots > 0), "Players must launch real validated shots");
  const pa = await request("/profile", a.token);
  const pb = await request("/profile", b.token);
  assert.equal(pa.matchesPlayed, 1);
  assert.equal(pb.matchesPlayed, 1);
  const leaderboard = await request("/ranking?kind=best&period=all&page=1");
  assert.ok(leaderboard.entries.some((entry) => entry.playerId === a.player.id));
  const rematchA = once(sa, "match:found");
  const rematchB = once(sb, "match:found");
  await emit(sa, "match:rematch");
  await emit(sb, "match:rematch");
  const [againA, againB] = await Promise.all([rematchA, rematchB]);
  assert.notEqual(againA.matchId, foundA.matchId);
  assert.equal(againA.matchId, againB.matchId);
  const forfeitedA = once(sa, "match:result");
  const forfeitedB = once(sb, "match:result");
  await emit(sa, "match:leave");
  const [forfeitA, forfeitB] = await Promise.all([forfeitedA, forfeitedB]);
  assert.deepEqual(forfeitA, forfeitB);
  assert.equal(forfeitA.winnerId, b.player.id);
  console.log(JSON.stringify({ status: "passed", elapsedMs: elapsed, sharedSnapshots: common.length, result: resultA, controllers: [ca.stats(), cb.stats()], rematchForfeit: true }, null, 2));
} finally {
  for (const socket of sockets) socket.disconnect();
}
