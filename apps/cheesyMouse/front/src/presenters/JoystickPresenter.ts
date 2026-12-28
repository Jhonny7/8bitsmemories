import type { Direction, Point } from "../../../shared/types";

export const JOYSTICK_RADIUS = 44;
export const JOYSTICK_DEADZONE = 6;

export function joystickOffset(
  dx: number,
  dy: number,
): { offset: Point; direction: Direction | null } {
  const distance = Math.hypot(dx, dy);
  if (!Number.isFinite(distance) || distance < JOYSTICK_DEADZONE)
    return { offset: { x: 0, y: 0 }, direction: null };
  const amount = Math.min(distance, JOYSTICK_RADIUS) / distance;
  return {
    offset: { x: dx * amount, y: dy * amount },
    direction:
      Math.abs(dx) >= Math.abs(dy)
        ? dx > 0
          ? "right"
          : "left"
        : dy > 0
          ? "down"
          : "up",
  };
}

interface JoystickSnapshot {
  active: boolean;
  offset: Point;
}

export class JoystickPresenter {
  private state: JoystickSnapshot = { active: false, offset: { x: 0, y: 0 } };
  private listeners = new Set<() => void>();
  private pointer: number | null = null;
  private origin: Point = { x: 0, y: 0 };

  constructor(
    private input: (source: string, direction: Direction | null) => void,
  ) {}

  snapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private update(state: JoystickSnapshot) {
    this.state = state;
    this.listeners.forEach((listener) => listener());
  }

  begin(pointer: number, point: Point, origin: Point): boolean {
    if (this.pointer !== null) return false;
    this.pointer = pointer;
    this.origin = origin;
    this.move(pointer, point);
    return true;
  }

  move(pointer: number, point: Point) {
    if (this.pointer !== pointer) return;
    const { offset, direction } = joystickOffset(
      point.x - this.origin.x,
      point.y - this.origin.y,
    );
    this.update({ active: true, offset });
    this.input(`joystick:${pointer}`, direction);
  }

  release(pointer: number) {
    if (this.pointer !== pointer) return;
    this.input(`joystick:${pointer}`, null);
    this.pointer = null;
    this.update({ active: false, offset: { x: 0, y: 0 } });
  }

  reset = () => {
    if (this.pointer !== null) this.release(this.pointer);
  };
}
