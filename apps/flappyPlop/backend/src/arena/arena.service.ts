import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import type { Socket } from 'socket.io';
import { applyInput, birdById, birdPower, createMatch, finishMatch, scenarioById, snapshot, stepMatch } from '../../../shared';
import type { MatchState, PlayerConfig, PlayerInput } from '../../../shared';
import { PlayerRepository } from '../database/contracts';
import type { MatchResult, PlayerProfile } from '../database/contracts';

type Selection = { birdId: string; scenarioId: string };
type Entry = { profile: PlayerProfile; selection: Selection; joinedAt: number };
type PrivateRoom = { code: string; owner: Entry; expiresAt: number };
type ArenaMatch = {
  id: string;
  state: MatchState;
  entries: [Entry, Entry];
  startedAt: Date;
  lastTickAt: number;
  lastSnapshotAt: number;
  disconnectedAt: Map<string, number>;
  rematch: Set<string>;
  finalizing: boolean;
  result: MatchResult | null;
  finishedAt: number | null;
  retryAt: number;
};

function object(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('VALIDATION_FAILED');
  return input as Record<string, unknown>;
}

@Injectable()
export class ArenaService implements OnModuleInit, OnModuleDestroy {
  private readonly clients = new Map<string, Socket>();
  private readonly queue = new Map<string, Entry>();
  private readonly rooms = new Map<string, PrivateRoom>();
  private readonly matches = new Map<string, ArenaMatch>();
  private readonly playerMatches = new Map<string, string>();
  private readonly pending = new Set<string>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastMatchmakingAt = 0;

  constructor(private readonly repository: PlayerRepository) {}

  onModuleInit(): void {
    this.timer = setInterval(() => this.tick(), 20);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.clients.clear();
    this.queue.clear();
    this.rooms.clear();
    this.matches.clear();
    this.playerMatches.clear();
  }

  hasActiveMatch(playerId: string): boolean {
    const match = this.matchFor(playerId);
    return this.pending.has(playerId) || Boolean(match && (match.state.phase !== 'finished' || match.finalizing || !match.result));
  }

  connect(profile: PlayerProfile, socket: Socket): void {
    const previous = this.clients.get(profile.id);
    this.clients.set(profile.id, socket);
    if (previous && previous.id !== socket.id) previous.disconnect(true);
    const match = this.matchFor(profile.id);
    if (!match) return;
    match.disconnectedAt.delete(profile.id);
    socket.emit('match:found', { matchId: match.id, playerId: profile.id, snapshot: snapshot(match.state) });
    if (match.result) socket.emit('match:result', match.result);
  }

  disconnect(playerId: string, socketId: string): void {
    if (this.clients.get(playerId)?.id !== socketId) return;
    this.clients.delete(playerId);
    this.queue.delete(playerId);
    this.removeRooms(playerId);
    const match = this.matchFor(playerId);
    if (match && match.state.phase !== 'finished') {
      const player = match.state.players.find((entry) => entry.id === playerId);
      if (player) player.moveX = 0;
      match.disconnectedAt.set(playerId, performance.now());
    }
  }

  async joinQueue(playerId: string, input: unknown): Promise<{ status: string }> {
    return this.lock(playerId, async () => {
      this.assertIdle(playerId);
      const profile = await this.repository.profile(playerId);
      const selection = this.selection(profile, input);
      if (!this.clients.has(playerId)) throw new Error('CONNECTION_REQUIRED');
      this.removeRooms(playerId);
      this.queue.set(playerId, { profile, selection, joinedAt: performance.now() });
      this.emit(playerId, 'queue:status', { status: 'searching' });
      this.matchmake();
      return { status: 'searching' };
    });
  }

  leaveQueue(playerId: string): { status: string } {
    this.queue.delete(playerId);
    this.removeRooms(playerId);
    this.emit(playerId, 'queue:status', { status: 'cancelled' });
    return { status: 'cancelled' };
  }

  async createRoom(playerId: string, input: unknown): Promise<{ code: string }> {
    return this.lock(playerId, async () => {
      this.assertIdle(playerId);
      const profile = await this.repository.profile(playerId);
      const selection = this.selection(profile, input);
      if (!this.clients.has(playerId)) throw new Error('CONNECTION_REQUIRED');
      this.queue.delete(playerId);
      this.removeRooms(playerId);
      let code = randomBytes(4).toString('hex').toUpperCase();
      while (this.rooms.has(code)) code = randomBytes(4).toString('hex').toUpperCase();
      const now = performance.now();
      this.rooms.set(code, { code, owner: { profile, selection, joinedAt: now }, expiresAt: now + 120000 });
      this.emit(playerId, 'room:created', { code });
      return { code };
    });
  }

  async joinRoom(playerId: string, input: unknown): Promise<{ matchId: string }> {
    return this.lock(playerId, async () => {
      this.assertIdle(playerId);
      const body = object(input);
      if (typeof body.code !== 'string' || !/^[A-F0-9]{8}$/i.test(body.code)) throw new Error('ROOM_INVALID');
      const profile = await this.repository.profile(playerId);
      const room = this.rooms.get(body.code.toUpperCase());
      if (!room || room.expiresAt < performance.now() || !this.clients.has(room.owner.profile.id)) throw new Error('ROOM_NOT_FOUND');
      if (room.owner.profile.id === playerId) throw new Error('ROOM_INVALID');
      const ownerProfile = await this.repository.profile(room.owner.profile.id);
      if (this.rooms.get(room.code) !== room) throw new Error('ROOM_NOT_FOUND');
      room.owner = { ...room.owner, profile: ownerProfile };
      const selection = this.selection(profile, { birdId: body.birdId, scenarioId: room.owner.selection.scenarioId }, false);
      if (!this.clients.has(playerId) || this.hasActiveMatch(room.owner.profile.id)) throw new Error('MATCH_ACTIVE');
      this.queue.delete(playerId);
      this.removeRooms(playerId);
      this.rooms.delete(room.code);
      return { matchId: this.startMatch(room.owner, { profile, selection, joinedAt: performance.now() }).id };
    });
  }

  input(playerId: string, input: unknown): void {
    const body = object(input);
    if (Object.keys(body).some((key) => key !== 'seq' && key !== 'action' && key !== 'value')) throw new Error('VALIDATION_FAILED');
    if (body.action !== 'move' && body.value !== undefined) throw new Error('VALIDATION_FAILED');
    const match = this.matchFor(playerId);
    if (!match || match.state.phase !== 'playing') return;
    applyInput(match.state, playerId, body as unknown as PlayerInput);
  }

  async leaveMatch(playerId: string): Promise<void> {
    const match = this.matchFor(playerId);
    if (!match || match.state.phase === 'finished') return;
    finishMatch(match.state, playerId);
    await this.finalize(match);
  }

  async rematch(playerId: string): Promise<{ status: string }> {
    return this.lock(playerId, async () => {
      const previous = this.matchFor(playerId);
      if (!previous || !previous.result || previous.finalizing) throw new Error('MATCH_NOT_FINISHED');
      if (performance.now() - (previous.finishedAt ?? 0) > 120000) throw new Error('MATCH_NOT_FOUND');
      previous.rematch.add(playerId);
      if (previous.rematch.size < 2) return { status: 'waiting' };
      const profiles = await Promise.all(previous.entries.map((entry) => this.repository.profile(entry.profile.id)));
      if (previous.entries.some((entry) => this.matchFor(entry.profile.id)?.id !== previous.id || !this.clients.has(entry.profile.id))) throw new Error('OPPONENT_DISCONNECTED');
      const entries = previous.entries.map((entry, index): Entry => ({ profile: profiles[index], selection: this.selection(profiles[index], entry.selection), joinedAt: performance.now() }));
      previous.rematch.clear();
      this.startMatch(entries[0], entries[1]);
      return { status: 'started' };
    });
  }

  private async lock<T>(playerId: string, action: () => Promise<T>): Promise<T> {
    if (this.pending.has(playerId)) throw new Error('REQUEST_BUSY');
    this.pending.add(playerId);
    try {
      return await action();
    } finally {
      this.pending.delete(playerId);
    }
  }

  private assertIdle(playerId: string): void {
    const match = this.matchFor(playerId);
    if (match && (match.state.phase !== 'finished' || !match.result)) throw new Error('MATCH_ACTIVE');
  }

  private selection(profile: PlayerProfile, input: unknown, checkScenario = true): Selection {
    const body = object(input);
    if (typeof body.birdId !== 'string' || typeof body.scenarioId !== 'string') throw new Error('VALIDATION_FAILED');
    birdById(body.birdId);
    scenarioById(body.scenarioId);
    if (!profile.unlockedBirds.includes(body.birdId)) throw new Error('BIRD_LOCKED');
    if (checkScenario && !profile.unlockedScenarios.includes(body.scenarioId)) throw new Error('SCENARIO_LOCKED');
    return { birdId: body.birdId, scenarioId: body.scenarioId };
  }

  private matchFor(playerId: string): ArenaMatch | undefined {
    const id = this.playerMatches.get(playerId);
    return id ? this.matches.get(id) : undefined;
  }

  private removeRooms(playerId: string): void {
    for (const [code, room] of this.rooms) if (room.owner.profile.id === playerId) this.rooms.delete(code);
  }

  private emit(playerId: string, event: string, value: unknown): void {
    this.clients.get(playerId)?.emit(event, value);
  }

  private matchmake(): void {
    const entries = [...this.queue.values()].sort((a, b) => a.joinedAt - b.joinedAt);
    const now = performance.now();
    for (let index = 0; index < entries.length; index++) {
      const a = entries[index];
      if (!this.queue.has(a.profile.id)) continue;
      const range = 150 + Math.floor((now - a.joinedAt) / 1000) * 20;
      const powerRange = 6 + Math.floor((now - a.joinedAt) / 2000);
      const power = birdPower(a.profile.upgrades[a.selection.birdId]);
      const b = entries.slice(index + 1).find((candidate) => this.queue.has(candidate.profile.id) && Math.abs(candidate.profile.rating - a.profile.rating) <= range && Math.abs(birdPower(candidate.profile.upgrades[candidate.selection.birdId]) - power) <= powerRange);
      if (b) this.startMatch(a, b);
    }
  }

  private startMatch(a: Entry, b: Entry): ArenaMatch {
    for (const entry of [a, b]) {
      this.queue.delete(entry.profile.id);
      this.removeRooms(entry.profile.id);
    }
    const selected = randomInt(2) === 0 ? a.selection.scenarioId : b.selection.scenarioId;
    const players = [a, b].map((entry): PlayerConfig => ({ id: entry.profile.id, alias: entry.profile.alias, birdId: entry.selection.birdId, upgrades: entry.profile.upgrades[entry.selection.birdId] ?? {} }));
    const now = performance.now();
    const match: ArenaMatch = {
      id: randomUUID(),
      state: createMatch(randomInt(1, 2147483647), selected, players),
      entries: [a, b],
      startedAt: new Date(),
      lastTickAt: now,
      lastSnapshotAt: now,
      disconnectedAt: new Map(),
      rematch: new Set(),
      finalizing: false,
      result: null,
      finishedAt: null,
      retryAt: 0,
    };
    this.matches.set(match.id, match);
    const view = snapshot(match.state);
    for (const entry of [a, b]) {
      this.playerMatches.set(entry.profile.id, match.id);
      this.emit(entry.profile.id, 'match:found', { matchId: match.id, playerId: entry.profile.id, snapshot: view });
    }
    return match;
  }

  private tick(): void {
    const now = performance.now();
    for (const [code, room] of this.rooms) if (room.expiresAt < now) this.rooms.delete(code);
    if (now - this.lastMatchmakingAt >= 1000) {
      this.lastMatchmakingAt = now;
      this.matchmake();
    }
    for (const [id, match] of this.matches) {
      if (match.result && now - (match.finishedAt ?? now) > 120000) {
        this.matches.delete(id);
        for (const entry of match.entries) if (this.playerMatches.get(entry.profile.id) === id) this.playerMatches.delete(entry.profile.id);
        continue;
      }
      if (match.state.phase === 'finished') {
        if (!match.result && !match.finalizing && now >= match.retryAt) void this.finalize(match);
        continue;
      }
      const elapsed = now - match.lastTickAt;
      match.lastTickAt = now;
      stepMatch(match.state, Math.min(60000, elapsed));
      for (const [playerId, disconnectedAt] of match.disconnectedAt) {
        if (now - disconnectedAt >= 15000 && (match.state.phase as string) !== 'finished') finishMatch(match.state, playerId);
      }
      if (now - match.lastSnapshotAt >= 90 || (match.state.phase as string) === 'finished') {
        match.lastSnapshotAt = now;
        const view = snapshot(match.state);
        for (const entry of match.entries) this.emit(entry.profile.id, 'match:snapshot', view);
      }
      if ((match.state.phase as string) === 'finished') void this.finalize(match);
    }
  }

  private async finalize(match: ArenaMatch): Promise<void> {
    if (match.finalizing || match.result) return;
    match.finalizing = true;
    match.finishedAt ??= performance.now();
    try {
      match.result = await this.repository.finalize({ matchId: match.id, snapshot: snapshot(match.state), startedAt: match.startedAt, endedAt: new Date() });
      for (const entry of match.entries) this.emit(entry.profile.id, 'match:result', match.result);
    } catch {
      match.retryAt = performance.now() + 3000;
      for (const entry of match.entries) this.emit(entry.profile.id, 'app:error', { code: 'RESULT_PENDING' });
    } finally {
      match.finalizing = false;
    }
  }
}
