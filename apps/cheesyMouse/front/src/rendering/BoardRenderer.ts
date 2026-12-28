import { mechanismActive } from "../../../shared/engine";
import {
  THEMES,
  same,
  type Cue,
  type Direction,
  type GameState,
  type Level,
  type Point,
} from "../../../shared/types";
import {
  characterClip,
  frameAt,
  objectClip,
  spriteUrl,
  type Clip,
  type Sheet,
} from "./sprites";

interface RenderModel {
  level: Level;
  state: GameState;
  effects: Cue[];
  speed: number;
  reduced: boolean;
}
interface Motion {
  from: Point;
  to: Point;
  started: number;
  duration: number;
}
const TILE = 64;
const BORDER = 18;
const sheets = new Map<Sheet, Promise<HTMLImageElement>>();

function loadSheet(sheet: Sheet): Promise<HTMLImageElement> {
  const cached = sheets.get(sheet);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      sheets.delete(sheet);
      reject(new Error("sprites"));
    };
    image.src = spriteUrl(sheet);
  });
  sheets.set(sheet, promise);
  return promise;
}

export class BoardRenderer {
  private context: CanvasRenderingContext2D;
  private assets = new Map<Sheet, HTMLImageElement>();
  private model: RenderModel;
  private terrain: HTMLCanvasElement | null = null;
  private terrainKey = "";
  private motions = new Map<string, Motion>();
  private openings = new Map<string, number>();
  private mouseAction = "idle";
  private actionStarted = 0;
  private actionUntil = 0;
  private victoryStarted = 0;
  private lossStarted = 0;
  private mechanismAnimations = new Map<
    string,
    { started: number; active: boolean }
  >();
  private breaking = new Map<number, number>();
  private frame = 0;
  private lastDraw = 0;
  private disposed = false;
  private observer: ResizeObserver;
  private width = 0;
  private height = 0;
  private particles: { point: Point; started: number; color: string }[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    model: RenderModel,
    private fail: () => void,
    private ready: () => void = () => undefined,
  ) {
    this.context = canvas.getContext("2d")!;
    this.model = model;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas.parentElement!);
    this.resize();
    Promise.all(
      (["mouse", "cat", "items"] as Sheet[]).map(async (sheet) => {
        this.assets.set(sheet, await loadSheet(sheet));
      }),
    )
      .then(() => {
        if (this.disposed) return;
        this.terrain = null;
        this.draw(performance.now());
        this.canvas.dataset.ready = "true";
        this.ready();
        this.frame = requestAnimationFrame(this.tick);
      })
      .catch(() => {
        if (!this.disposed) this.fail();
      });
  }

  private resize() {
    const bounds = this.canvas.parentElement!.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = bounds.width;
    this.height = bounds.height;
    this.canvas.width = Math.max(1, Math.round(bounds.width * ratio));
    this.canvas.height = Math.max(1, Math.round(bounds.height * ratio));
  }

  update(model: RenderModel) {
    const now = performance.now();
    const previous = this.model;
    const fresh =
      previous.level !== model.level ||
      model.state.moves < previous.state.moves;
    if (fresh) {
      this.motions.clear();
      this.openings.clear();
      this.mouseAction = "idle";
      this.actionUntil = 0;
      this.victoryStarted = 0;
      this.lossStarted = 0;
      this.mechanismAnimations.clear();
      this.breaking.clear();
      this.particles = [];
    }
    const animate = (id: string, before: Point, after: Point) => {
      if (same(before, after)) return;
      const distance =
        Math.abs(before.x - after.x) + Math.abs(before.y - after.y);
      const from = this.position(id, before, now);
      this.motions.set(id, {
        from: distance > 1 && !model.effects.includes("move") ? after : from,
        to: after,
        started: now,
        duration: fresh || model.reduced ? 0 : model.speed,
      });
    };
    if (!fresh) {
      for (const entity of model.level.entities) {
        if (
          entity.type === "door" &&
          model.state.opened.includes(entity.id) &&
          !previous.state.opened.includes(entity.id)
        )
          this.openings.set(entity.id, now);
        if (
          entity.type === "gate" &&
          mechanismActive(model.level, model.state, entity) &&
          !mechanismActive(previous.level, previous.state, entity)
        )
          this.openings.set(entity.id, now);
      }
      animate("mouse", previous.state.mouse, model.state.mouse);
      for (const [id, position] of Object.entries(model.state.boxes)) {
        const before = previous.state.boxes[id];
        if (before) animate(id, before, position);
      }
      for (const cat of model.level.entities.filter(
        (entity) => entity.type === "cat",
      )) {
        const route = cat.route!;
        animate(
          cat.id,
          route[previous.state.cats[cat.id] ?? 0],
          route[model.state.cats[cat.id] ?? 0],
        );
      }
    }
    const mouseMotion = this.motions.get("mouse");
    const contactDelay =
      !fresh && mouseMotion
        ? Math.max(0, mouseMotion.started + mouseMotion.duration - now)
        : 0;
    const catDelay = model.level.entities
      .filter((entity) => entity.type === "cat")
      .reduce((delay, cat) => {
        const motion = this.motions.get(cat.id);
        return motion
          ? Math.max(delay, motion.started + motion.duration - now)
          : delay;
      }, 0);
    if (model.state.status === "won" && previous.state.status !== "won")
      this.victoryStarted = now + contactDelay;
    if (model.state.status === "lost" && previous.state.status !== "lost")
      this.lossStarted = now + Math.max(contactDelay, catDelay);
    for (const index of model.state.broken) {
      if (!previous.state.broken.includes(index)) this.breaking.set(index, now);
    }
    const active = (state: GameState, entity: Level["entities"][number]) =>
      entity.type === "switch"
        ? state.switches.includes(entity.id)
        : entity.type === "plate"
          ? same(entity, state.mouse) ||
            Object.values(state.boxes).some((box) => same(box, entity))
          : mechanismActive(model.level, state, entity);
    if (!fresh)
      for (const entity of model.level.entities.filter((entity) =>
        ["switch", "plate", "bridge"].includes(entity.type),
      )) {
        if (active(previous.state, entity) !== active(model.state, entity))
          this.mechanismAnimations.set(entity.id, {
            started: now + contactDelay,
            active: active(model.state, entity),
          });
      }
    const interaction = ["cheese", "key", "box", "ice", "switch", "plate"].find(
      (cue) => model.effects.includes(cue as Cue),
    );
    if (interaction) {
      this.mouseAction = interaction;
      this.actionStarted =
        now +
        (interaction === "box" || interaction === "ice" ? 0 : contactDelay);
      this.actionUntil =
        this.actionStarted +
        (interaction === "cheese" || interaction === "key" ? 340 : 400);
    } else if (!same(previous.state.mouse, model.state.mouse))
      this.actionUntil = 0;
    if (
      !model.reduced &&
      model.effects.some((cue) =>
        ["cheese", "key", "portal", "box", "ice"].includes(cue),
      )
    ) {
      this.particles.push({
        point: { ...model.state.mouse },
        started: now + contactDelay,
        color: model.effects.includes("ice") ? "#dcf5ff" : "#ffe6a2",
      });
      this.particles = this.particles.slice(-10);
    }
    this.model = model;
  }

  private position(id: string, fallback: Point, now: number): Point {
    const motion = this.motions.get(id);
    if (!motion) return fallback;
    const progress = motion.duration
      ? Math.min(1, (now - motion.started) / motion.duration)
      : 1;
    const ease = progress * progress * (3 - 2 * progress);
    return {
      x: motion.from.x + (motion.to.x - motion.from.x) * ease,
      y: motion.from.y + (motion.to.y - motion.from.y) * ease,
    };
  }

  private moving(id: string, now: number) {
    const motion = this.motions.get(id);
    return Boolean(motion && now < motion.started + motion.duration + 70);
  }

  private sprite(
    context: CanvasRenderingContext2D,
    clip: Clip,
    point: Point,
    now: number,
    size = 64,
    elapsed = now,
  ) {
    const image = this.assets.get(clip.sheet);
    if (!image) return;
    const width = image.width / clip.columns;
    const height = image.height / clip.rows;
    const frame = frameAt(clip, elapsed, this.model.reduced);
    context.drawImage(
      image,
      frame * width,
      clip.row * height,
      width,
      height,
      BORDER + point.x * TILE + (TILE - size) / 2,
      BORDER + point.y * TILE + (TILE - size) / 2 - 3,
      size,
      size,
    );
  }

  private drawTerrain() {
    const { level } = this.model;
    const key = JSON.stringify([level.theme, level.terrain]);
    if (this.terrain && this.terrainKey === key) return;
    const terrain = document.createElement("canvas");
    terrain.width = level.width * TILE + BORDER * 2;
    terrain.height = level.height * TILE + BORDER * 2;
    const context = terrain.getContext("2d")!;
    const wallColors = [
      "#c88728",
      "#d28a31",
      "#a98c38",
      "#cfaa58",
      "#b96a2a",
      "#b67836",
    ];
    const wall = wallColors[THEMES.indexOf(level.theme)];
    context.fillStyle = "#321b10";
    context.fillRect(0, 0, terrain.width, terrain.height);
    context.strokeStyle = "#f5bc4d";
    context.lineWidth = 4;
    context.strokeRect(4, 4, terrain.width - 8, terrain.height - 8);
    for (let y = 0; y < level.height; y++) {
      for (let x = 0; x < level.width; x++) {
        const tile = level.terrain[y][x];
        const px = BORDER + x * TILE;
        const py = BORDER + y * TILE;
        context.fillStyle =
          tile === "#"
            ? wall
            : tile === "~"
              ? "#1b100b"
              : tile === "i"
                ? "#497a95"
                : (x + y) % 2
                  ? "#4b3424"
                  : "#503929";
        context.fillRect(px, py, TILE, TILE);
        if (tile === "#") {
          context.fillStyle = "#774315";
          context.fillRect(px, py + 58, TILE, 6);
          context.fillRect(px + 58, py, 6, TILE);
          context.fillStyle = "#ffdb78";
          context.fillRect(px + 3, py + 3, 54, 4);
          context.fillRect(px + 3, py + 7, 4, 46);
          context.fillStyle = "#975514";
          const variant = (x * 3 + y * 7) % 3;
          context.fillRect(px + 15 + variant * 5, py + 19, 9, 8);
          context.fillRect(px + 37, py + 38 - variant * 4, 11, 10);
          context.fillStyle = "#e8a93e";
          context.fillRect(px + 16 + variant * 5, py + 26, 8, 3);
          context.fillRect(px + 38, py + 47 - variant * 4, 10, 3);
        } else {
          context.strokeStyle = tile === "~" ? "#d18c4b" : "#ffffff0c";
          context.lineWidth = tile === "~" ? 3 : 1;
          context.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
          if (tile === "f") {
            context.strokeStyle = "#f0bd71";
            context.lineWidth = 4;
            context.beginPath();
            context.moveTo(px + 34, py + 5);
            context.lineTo(px + 23, py + 23);
            context.lineTo(px + 38, py + 37);
            context.lineTo(px + 24, py + 58);
            context.stroke();
          }
          if (tile === "i") {
            context.fillStyle = "#a4e6ee";
            context.fillRect(px + 12, py + 12, 24, 4);
            context.fillRect(px + 32, py + 44, 20, 4);
          }
        }
        if ("^v<>".includes(tile)) {
          context.save();
          context.translate(BORDER + x * TILE + 32, BORDER + y * TILE + 32);
          context.rotate(
            (({ "^": 0, ">": 90, v: 180, "<": 270 }[tile] ?? 0) * Math.PI) /
              180,
          );
          context.shadowColor = "#372c20";
          context.shadowBlur = 4;
          context.fillStyle = "#ffe5a1";
          context.beginPath();
          context.moveTo(0, -19);
          context.lineTo(17, 0);
          context.lineTo(7, 0);
          context.lineTo(7, 19);
          context.lineTo(-7, 19);
          context.lineTo(-7, 0);
          context.lineTo(-17, 0);
          context.closePath();
          context.fill();
          context.restore();
        }
      }
    }
    this.terrain = terrain;
    this.terrainKey = key;
  }

  private draw(now: number) {
    const { level, state, reduced } = this.model;
    this.drawTerrain();
    const context = this.context;
    context.resetTransform();
    context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const logicalWidth = level.width * TILE + BORDER * 2;
    const logicalHeight = level.height * TILE + BORDER * 2;
    const scale = Math.min(
      this.canvas.width / logicalWidth,
      this.canvas.height / logicalHeight,
    );
    context.translate(
      (this.canvas.width - logicalWidth * scale) / 2,
      (this.canvas.height - logicalHeight * scale) / 2,
    );
    context.scale(scale, scale);
    context.imageSmoothingEnabled = false;
    context.drawImage(this.terrain!, 0, 0);
    for (const index of state.broken) {
      const x = index % level.width;
      const y = Math.floor(index / level.width);
      context.fillStyle = "#1b100b";
      context.fillRect(BORDER + x * TILE, BORDER + y * TILE, TILE, TILE);
      context.strokeStyle = "#d18c4b";
      context.lineWidth = 3;
      context.strokeRect(
        BORDER + x * TILE + 2,
        BORDER + y * TILE + 2,
        TILE - 4,
        TILE - 4,
      );
    }
    for (const [index, started] of this.breaking) {
      const progress = (now - started) / 520;
      if (progress >= 1 || reduced) {
        this.breaking.delete(index);
        continue;
      }
      const x = index % level.width;
      const y = Math.floor(index / level.width);
      context.save();
      context.globalAlpha = 1 - progress;
      for (let piece = 0; piece < 4; piece++) {
        const column = piece % 2;
        const row = Math.floor(piece / 2);
        context.fillStyle = "#987044";
        context.fillRect(
          BORDER + x * TILE + column * 32 + (column ? 1 : -1) * progress * 12,
          BORDER + y * TILE + row * 32 + progress * progress * 22,
          29,
          29,
        );
      }
      context.restore();
    }
    const ground = level.entities.filter((entity) =>
      ["plate", "bridge", "portal", "trap"].includes(entity.type),
    );
    for (const entity of ground) {
      const active =
        entity.type === "plate"
          ? same(entity, state.mouse) ||
            Object.values(state.boxes).some((box) => same(box, entity))
          : mechanismActive(level, state, entity);
      const triggered =
        entity.type === "trap" &&
        state.reason === "trap" &&
        now >= this.lossStarted &&
        same(entity, state.mouse);
      const animation = this.mechanismAnimations.get(entity.id);
      const changing =
        animation &&
        now >= animation.started &&
        now - animation.started < 500 &&
        !reduced;
      this.sprite(
        context,
        objectClip(
          entity.type,
          entity.color ?? "blue",
          active,
          triggered || Boolean(changing),
          changing ? !animation.active : false,
        ),
        entity,
        now,
        64,
        triggered
          ? now - this.lossStarted
          : changing
            ? now - animation.started
            : now,
      );
    }
    this.sprite(
      context,
      objectClip("exit", "red", !state.remaining.length),
      level.exit,
      now,
      74,
    );
    for (const entity of level.entities) {
      if (
        ["box", "cat", "plate", "bridge", "portal", "trap"].includes(
          entity.type,
        )
      )
        continue;
      if (entity.type === "cheese" && !state.remaining.includes(entity.id))
        continue;
      if (entity.type === "key" && state.collectedKeys.includes(entity.id))
        continue;
      const opened =
        (entity.type === "door" && state.opened.includes(entity.id)) ||
        (entity.type === "gate" && mechanismActive(level, state, entity));
      if (opened) {
        const started = this.openings.get(entity.id);
        if (started !== undefined && now - started < 450 && !reduced)
          this.sprite(
            context,
            objectClip(entity.type, entity.color, false, true),
            entity,
            now,
            66,
            now - started,
          );
        continue;
      }
      const active =
        entity.type === "switch" ? state.switches.includes(entity.id) : true;
      const animation = this.mechanismAnimations.get(entity.id);
      const changing =
        animation &&
        now >= animation.started &&
        now - animation.started < 500 &&
        !reduced;
      const size = entity.type === "cheese" ? 58 : 66;
      if (entity.type === "cheese" && !reduced) {
        context.save();
        context.shadowColor = "#ffe18c";
        context.shadowBlur = 9 + Math.sin(now / 500) * 3;
        this.sprite(
          context,
          objectClip("cheese"),
          { x: entity.x, y: entity.y + Math.sin(now / 360 + entity.x) * 0.025 },
          now,
          size,
        );
        context.restore();
      } else
        this.sprite(
          context,
          objectClip(
            entity.type,
            entity.color,
            active,
            Boolean(changing),
            changing ? !animation.active : false,
          ),
          entity,
          now,
          size,
          changing ? now - animation.started : now,
        );
    }
    for (const [id, point] of Object.entries(state.boxes))
      this.sprite(
        context,
        objectClip("box", "red", true, this.moving(id, now)),
        this.position(id, point, now),
        now,
        70,
      );
    for (const cat of level.entities.filter(
      (entity) => entity.type === "cat",
    )) {
      const route = cat.route!;
      const index = state.cats[cat.id] ?? 0;
      const point = route[index];
      const previous = route[(index + route.length - 1) % route.length];
      const facing: Direction =
        point.x > previous.x
          ? "right"
          : point.x < previous.x
            ? "left"
            : point.y < previous.y
              ? "up"
              : "down";
      this.sprite(
        context,
        characterClip(
          "cat",
          facing,
          state.reason === "cat" &&
            now >= this.lossStarted &&
            same(point, state.mouse)
            ? "catch"
            : this.moving(cat.id, now)
              ? "walk"
              : "idle",
        ),
        this.position(cat.id, point, now),
        now,
        70,
        state.reason === "cat" ? now - this.lossStarted : now,
      );
    }
    const elapsedVictory = now - this.victoryStarted;
    const action =
      state.status === "lost" && now >= this.lossStarted
        ? (state.reason ?? "trap")
        : state.status === "won" && now >= this.victoryStarted
          ? elapsedVictory < 1000
            ? "win"
            : "burrow"
          : now >= this.actionStarted && now < this.actionUntil
            ? this.mouseAction
            : this.moving("mouse", now)
              ? "walk"
              : "idle";
    if (state.status !== "won" || elapsedVictory < 1700) {
      const clip = characterClip("mouse", state.facing, action);
      const mouse = this.position("mouse", state.mouse, now);
      const hazardProgress =
        state.status === "lost" && now >= this.lossStarted
          ? Math.min(1, (now - this.lossStarted) / 900)
          : 0;
      context.save();
      const motion = this.motions.get("mouse");
      if (
        !reduced &&
        motion &&
        Math.abs(motion.to.x - motion.from.x) +
          Math.abs(motion.to.y - motion.from.y) ===
          2 &&
        now < motion.started + motion.duration
      ) {
        const progress = (now - motion.started) / motion.duration;
        context.translate(0, -Math.sin(progress * Math.PI) * 28);
      }
      if (!reduced && hazardProgress && state.reason === "fall") {
        const x = BORDER + mouse.x * TILE + TILE / 2;
        const y = BORDER + mouse.y * TILE + TILE / 2;
        context.translate(x, y);
        context.rotate(hazardProgress * Math.PI * 1.4);
        context.scale(1 - hazardProgress * 0.9, 1 - hazardProgress * 0.9);
        context.translate(-x, -y);
        context.globalAlpha = 1 - hazardProgress;
      } else if (!reduced && hazardProgress && state.reason === "trap") {
        context.translate(
          Math.sin(hazardProgress * 25) * (1 - hazardProgress) * 3,
          -Math.sin(hazardProgress * Math.PI) * 8,
        );
      } else if (!reduced && hazardProgress && state.reason === "loop") {
        const x = BORDER + mouse.x * TILE + TILE / 2;
        const y = BORDER + mouse.y * TILE + TILE / 2;
        context.translate(x, y);
        context.rotate(
          Math.sin(hazardProgress * 10) * (1 - hazardProgress) * 0.5,
        );
        context.translate(-x, -y);
      }
      this.sprite(
        context,
        clip,
        mouse,
        now,
        78,
        state.status === "lost"
          ? now - this.lossStarted
          : state.status === "won"
            ? elapsedVictory < 1000
              ? elapsedVictory
              : elapsedVictory - 1000
            : now < this.actionUntil
              ? now - this.actionStarted
              : now,
      );
      context.restore();
    }
    if (!reduced && state.reason === "fall" && now >= this.lossStarted) {
      const progress = Math.min(1, (now - this.lossStarted) / 900);
      context.save();
      context.strokeStyle = "#a5e7e6";
      context.lineWidth = 2;
      context.globalAlpha = 1 - progress;
      context.beginPath();
      context.ellipse(
        BORDER + state.mouse.x * TILE + 32,
        BORDER + state.mouse.y * TILE + 40,
        10 + progress * 23,
        4 + progress * 10,
        0,
        0,
        Math.PI * 2,
      );
      context.stroke();
      context.restore();
    }
    this.particles = this.particles.filter(
      (particle) => now - particle.started < 520,
    );
    for (const particle of this.particles) {
      const progress = (now - particle.started) / 520;
      if (progress < 0) continue;
      context.save();
      context.globalAlpha = 1 - progress;
      context.fillStyle = particle.color;
      for (let i = 0; i < 8; i++) {
        const radius = 10 + progress * 32;
        context.beginPath();
        context.arc(
          BORDER +
            particle.point.x * TILE +
            32 +
            Math.cos((i * Math.PI) / 4) * radius,
          BORDER +
            particle.point.y * TILE +
            30 +
            Math.sin((i * Math.PI) / 4) * radius -
            progress * 12,
          i % 2 ? 1.7 : 2.7,
          0,
          Math.PI * 2,
        );
        context.fill();
      }
      context.restore();
    }
  }

  private tick = (now: number) => {
    if (this.disposed) return;
    if (now - this.lastDraw >= (this.model.reduced ? 120 : 1000 / 24)) {
      this.draw(now);
      this.lastDraw = now;
    }
    this.frame = requestAnimationFrame(this.tick);
  };

  tileAt(clientX: number, clientY: number): Point | null {
    const bounds = this.canvas.getBoundingClientRect();
    const { level } = this.model;
    const width = level.width * TILE + BORDER * 2;
    const height = level.height * TILE + BORDER * 2;
    const scale = Math.min(bounds.width / width, bounds.height / height);
    const x = Math.floor(
      ((clientX - bounds.left - (bounds.width - width * scale) / 2) / scale -
        BORDER) /
        TILE,
    );
    const y = Math.floor(
      ((clientY - bounds.top - (bounds.height - height * scale) / 2) / scale -
        BORDER) /
        TILE,
    );
    return x >= 0 && y >= 0 && x < level.width && y < level.height
      ? { x, y }
      : null;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.terrain = null;
  }
}
