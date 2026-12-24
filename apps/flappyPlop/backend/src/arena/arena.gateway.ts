import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { AuthService } from '../auth/auth.service';
import { ArenaService } from './arena.service';
import type { PlayerProfile } from '../database/contracts';

type Ack = { ok: true; data?: unknown } | { ok: false; error: { code: string } };

@WebSocketGateway({
  maxHttpBufferSize: 8192,
  pingInterval: 10000,
  pingTimeout: 10000,
  cors: { origin: (origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) => {
    const allowed = String(process.env.ALLOWED_ORIGINS ?? '').split(',').map((value) => value.trim()).filter(Boolean);
    callback(null, !origin || allowed.includes(origin));
  } },
})
export class ArenaGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  private readonly rates = new Map<string, { startedAt: number; inputs: number; commands: number }>();

  constructor(private readonly auth: AuthService, private readonly arena: ArenaService) {}

  afterInit(server: Server): void {
    server.use(async (socket, next) => {
      try {
        const profile = await this.auth.verify(socket.handshake.auth?.token);
        socket.data.playerId = profile.id;
        socket.data.profile = profile;
        next();
      } catch {
        next(new Error('TOKEN_INVALID'));
      }
    });
  }

  handleConnection(socket: Socket): void {
    this.arena.connect(socket.data.profile as PlayerProfile, socket);
    delete socket.data.profile;
  }

  handleDisconnect(socket: Socket): void {
    this.rates.delete(socket.id);
    if (socket.data.playerId) this.arena.disconnect(socket.data.playerId, socket.id);
  }

  @SubscribeMessage('queue:join')
  joinQueue(@ConnectedSocket() socket: Socket, @MessageBody() input: unknown): Promise<Ack> {
    return this.command(socket, () => this.arena.joinQueue(socket.data.playerId, input));
  }

  @SubscribeMessage('queue:leave')
  leaveQueue(@ConnectedSocket() socket: Socket): Promise<Ack> {
    return this.command(socket, () => this.arena.leaveQueue(socket.data.playerId));
  }

  @SubscribeMessage('room:create')
  createRoom(@ConnectedSocket() socket: Socket, @MessageBody() input: unknown): Promise<Ack> {
    return this.command(socket, () => this.arena.createRoom(socket.data.playerId, input));
  }

  @SubscribeMessage('room:join')
  joinRoom(@ConnectedSocket() socket: Socket, @MessageBody() input: unknown): Promise<Ack> {
    return this.command(socket, () => this.arena.joinRoom(socket.data.playerId, input));
  }

  @SubscribeMessage('match:input')
  input(@ConnectedSocket() socket: Socket, @MessageBody() input: unknown): void {
    try {
      this.authorize(socket, true);
      this.arena.input(socket.data.playerId, input);
    } catch (cause) {
      socket.emit('app:error', { code: this.errorCode(cause) });
    }
  }

  @SubscribeMessage('match:leave')
  leaveMatch(@ConnectedSocket() socket: Socket): Promise<Ack> {
    return this.command(socket, () => this.arena.leaveMatch(socket.data.playerId));
  }

  @SubscribeMessage('match:rematch')
  rematch(@ConnectedSocket() socket: Socket): Promise<Ack> {
    return this.command(socket, () => this.arena.rematch(socket.data.playerId));
  }

  private authorize(socket: Socket, input: boolean): void {
    if (!socket.data.playerId) throw new Error('TOKEN_INVALID');
    const now = performance.now();
    let rate = this.rates.get(socket.id);
    if (!rate || now - rate.startedAt >= 10000) {
      rate = { startedAt: now, inputs: 0, commands: 0 };
      this.rates.set(socket.id, rate);
    }
    if (input) rate.inputs++;
    else rate.commands++;
    const count = input ? rate.inputs : rate.commands;
    const limit = input ? 180 : 30;
    if (count > limit * 3) socket.disconnect(true);
    if (count > limit) throw new Error('RATE_LIMITED');
  }

  private async command(socket: Socket, action: () => unknown | Promise<unknown>): Promise<Ack> {
    try {
      this.authorize(socket, false);
      const data = await action();
      return data === undefined ? { ok: true } : { ok: true, data };
    } catch (cause) {
      return { ok: false, error: { code: this.errorCode(cause) } };
    }
  }

  private errorCode(cause: unknown): string {
    const code = cause instanceof Error ? cause.message : 'REQUEST_FAILED';
    return /^[A-Z][A-Z0-9_]{2,50}$/.test(code) ? code : 'REQUEST_FAILED';
  }
}
