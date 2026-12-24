import { io, type Socket } from "socket.io-client";
import type { FoundMatch, OfficialResult } from "../models/domain";
import type { MatchSnapshot, PlayerInput } from "../../../shared";

type Ack<T> = { ok: true; data?: T } | { ok: false; error: { code: string } };
type Callbacks = {
  onConnection: (connected: boolean) => void;
  onFound: (match: FoundMatch) => void;
  onSnapshot: (state: MatchSnapshot) => void;
  onResult: (result: OfficialResult) => void;
  onError: (code: string) => void;
  onRoom: (code: string) => void;
  onQueue: (status: string) => void;
};

export class MultiplayerService {
  private socket: Socket | null = null;

  connect(token: string, callbacks: Callbacks): void {
    this.disconnect();
    const url = String(import.meta.env.VITE_SOCKET_URL || window.location.origin);
    const socket = io(url, {
      path: String(import.meta.env.VITE_SOCKET_PATH || "/socket.io"),
      auth: { token },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelayMax: 3000
    });
    this.socket = socket;
    socket.on("connect", () => callbacks.onConnection(true));
    socket.on("disconnect", () => callbacks.onConnection(false));
    socket.on("connect_error", () => callbacks.onConnection(false));
    socket.on("match:found", callbacks.onFound);
    socket.on("match:snapshot", callbacks.onSnapshot);
    socket.on("match:result", callbacks.onResult);
    socket.on("app:error", (data: { code: string }) => callbacks.onError(data.code));
    socket.on("room:created", (data: { code: string }) => callbacks.onRoom(data.code));
    socket.on("queue:status", (data: { status: string }) => callbacks.onQueue(data.status));
  }

  request<T>(event: string, input?: unknown): Promise<T | undefined> {
    return new Promise((resolve, reject) => {
      if (!this.socket?.connected) {
        reject(new Error("CONNECTION_REQUIRED"));
        return;
      }
      this.socket.timeout(10000).emit(event, input ?? {}, (error: Error | null, response: Ack<T>) => {
        if (error) reject(new Error("REQUEST_FAILED"));
        else if (response && !response.ok) reject(new Error(response.error.code));
        else resolve(response?.ok ? response.data : undefined);
      });
    });
  }

  input(seq: number, action: PlayerInput["action"], value?: number): void {
    this.socket?.emit("match:input", { seq, action, ...(value === undefined ? {} : { value }) });
  }

  disconnect(): void {
    this.socket?.removeAllListeners();
    this.socket?.disconnect();
    this.socket = null;
  }
}
