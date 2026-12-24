import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { io } from 'socket.io-client';

const origin = process.env.FLAPPY_TEST_ORIGIN || 'http://127.0.0.1:8115';
const sockets = [];

async function api(path, token, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(origin + '/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: response.status, ...(await response.json()) };
}

function event(socket, name, timeout = 12000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { socket.off(name, handler); reject(new Error('Missing ' + name)); }, timeout);
    function handler(value) { clearTimeout(timer); resolve(value); }
    socket.once(name, handler);
  });
}

function command(socket, name, body = {}) {
  return new Promise((resolve, reject) => socket.timeout(10000).emit(name, body, (error, result) => {
    if (error || !result?.ok) reject(error || new Error(result?.error?.code));
    else resolve(result.data);
  }));
}

function socketFor(token) {
  const socket = io(origin, { transports: ['websocket'], auth: { token }, autoConnect: false });
  sockets.push(socket);
  return socket;
}

try {
  assert.equal((await api('/health')).data.testMode, true);
  const suffix = randomUUID().slice(0, 6);
  const a = (await api('/auth/anonymous', null, { uuid: randomUUID(), username: 'LifeA_' + suffix, language: 'en' })).data;
  const b = (await api('/auth/anonymous', null, { uuid: randomUUID(), username: 'LifeB_' + suffix, language: 'en' })).data;
  const sa = socketFor(a.token);
  const sb = socketFor(b.token);
  const connected = Promise.all([event(sa, 'connect'), event(sb, 'connect')]);
  sa.connect();
  sb.connect();
  await connected;
  const found = Promise.all([event(sa, 'match:found'), event(sb, 'match:found')]);
  await command(sa, 'queue:join', { birdId: 'pigeon', scenarioId: 'mexico' });
  await command(sb, 'queue:join', { birdId: 'pigeon', scenarioId: 'mexico' });
  const [ma, mb] = await found;
  assert.equal(ma.matchId, mb.matchId);
  assert.equal((await api('/auth/account', a.token, undefined, 'DELETE')).status, 409);
  let latest;
  sb.on('match:snapshot', (state) => { latest = state; });
  await new Promise((resolve) => setTimeout(resolve, 4000));
  const before = latest.timeMs;
  sa.disconnect();
  await new Promise((resolve) => setTimeout(resolve, 1200));
  const resumed = socketFor(a.token);
  const restore = event(resumed, 'match:found');
  resumed.connect();
  const restored = await restore;
  assert.equal(restored.matchId, ma.matchId);
  assert.ok(restored.snapshot.timeMs >= before + 1000);
  const invalid = event(resumed, 'app:error');
  resumed.emit('match:input', { seq: 1, action: 'flap', score: 999 });
  assert.equal((await invalid).code, 'VALIDATION_FAILED');
  const finished = Promise.all([event(resumed, 'match:result'), event(sb, 'match:result')]);
  await command(resumed, 'match:leave');
  const [ra, rb] = await finished;
  assert.deepEqual(ra, rb);
  assert.equal(ra.winnerId, b.player.id);
  assert.equal((await api('/auth/account', a.token, undefined, 'DELETE')).status, 200);
  assert.equal((await api('/profile', a.token)).status, 401);
  console.log(JSON.stringify({ status: 'passed', publicMatchmaking: true, reconnectKeepsClock: true, scoreInjectionRejected: true, activeDeletionRejected: true, forfeit: true, deletedTokenRejected: true }));
} finally {
  for (const socket of sockets) socket.disconnect();
}
