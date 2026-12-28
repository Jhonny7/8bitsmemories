import type { Direction } from "../../../shared/types";

export class SequentialMovement {
  private sources = new Map<string, Direction>();
  private revision = 0;
  private running: number | null = null;

  constructor(
    private attempt: (direction: Direction) => Promise<boolean>,
    private repeat: () => boolean = () => true,
  ) {}

  set(source: string, direction: Direction | null) {
    if (direction === null) {
      this.sources.delete(source);
      return;
    }
    if (this.sources.get(source) === direction) return;
    this.sources.delete(source);
    this.sources.set(source, direction);
    if (this.running === null) void this.drain(this.revision);
  }

  clear() {
    this.sources.clear();
    this.revision++;
  }

  private async drain(revision: number) {
    this.running = revision;
    try {
      while (revision === this.revision && this.sources.size) {
        const direction = [...this.sources.values()].at(-1)!;
        const moved = await this.attempt(direction);
        if (!this.repeat()) {
          this.sources.clear();
          break;
        }
        if (!moved && revision === this.revision && this.sources.size) {
          await new Promise((resolve) => setTimeout(resolve, 80));
        }
      }
    } finally {
      if (this.running === revision) {
        this.running = null;
        if (this.sources.size) void this.drain(this.revision);
      }
    }
  }
}
