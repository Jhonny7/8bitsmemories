import i18n from "../i18n";
import { SequentialMovement } from "./SequentialMovement";
import { travelDuration, reactionDuration } from "../rendering/timing";
import { OPPOSITE, type SpecialAction } from "../../../shared/types";
import { initialState, move } from "../../../shared/engine";
import type {
  CatalogEntry,
  Direction,
  GameState,
  Level,
  Cue,
} from "../../../shared/types";
import {
  browserStorage,
  completeLevel,
  defaultProgress,
  loadProgress,
  saveProgress,
  type Progress,
  type Settings,
} from "../models/storage";
import { loadCatalog, loadLevel } from "../models/levels";
import { GameAudio } from "../services/audio";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";

export type Screen = "home" | "worlds" | "levels" | "game" | "editor";
export type Drawer =
  | "settings"
  | "pause"
  | "victory"
  | "defeat"
  | "credits"
  | "reset"
  | "help"
  | null;
export interface AppSnapshot {
  screen: Screen;
  drawer: Drawer;
  catalog: CatalogEntry[];
  progress: Progress;
  world: number;
  level: Level | null;
  game: GameState | null;
  visual: GameState | null;
  busy: boolean;
  loading: boolean;
  error: string | null;
  saveWarning: boolean;
  effects: Cue[];
  editorTest: boolean;
  offlineReady: boolean;
  boardReady: boolean;
}

export class AppPresenter {
  private listeners = new Set<() => void>();
  private audio = new GameAudio();
  private generation = 0;
  private loadGeneration = 0;
  private movement = new SequentialMovement(
    (direction) =>
      this.step(direction, this.heldAction === "pull" ? "pull" : "walk"),
    () => !this.state.progress.settings.singleStep,
  );
  private pendingDrawer: Drawer = null;
  private aim: Direction = "down";
  private pendingAction: { kind: SpecialAction; direction: Direction } | null =
    null;
  private heldAction: SpecialAction | null = null;
  private actionUsed = false;
  private hiddenPaused = false;
  private state: AppSnapshot;

  constructor() {
    const saved = loadProgress(browserStorage, navigator.language);
    this.state = {
      screen: "home",
      drawer: null,
      catalog: [],
      progress: saved.progress,
      world: 1,
      level: null,
      game: null,
      visual: null,
      busy: false,
      loading: true,
      error: null,
      saveWarning: saved.recovered,
      effects: [],
      editorTest: false,
      offlineReady: false,
      boardReady: false,
    };
    this.applySettings();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  snapshot = () => this.state;

  private update(value: Partial<AppSnapshot>) {
    this.state = { ...this.state, ...value };
    this.listeners.forEach((listener) => listener());
  }

  private persist(progress: Progress) {
    const saved = saveProgress(browserStorage, progress);
    this.update({ progress, saveWarning: !saved });
  }

  private applySettings() {
    const settings = this.state.progress.settings;
    i18n.changeLanguage(settings.language);
    document.documentElement.lang = settings.language;
    document.documentElement.style.fontSize = `${16 * settings.fontSize}px`;
    document.documentElement.dataset.reduced = String(settings.reducedEffects);
    this.audio.configure(settings);
  }

  async initialize() {
    this.update({ loading: true, error: null });
    try {
      this.update({ catalog: await loadCatalog(), loading: false });
      document.title = i18n.t("appName");
    } catch {
      this.update({ loading: false, error: "errors.load" });
    }
  }

  readyOffline() {
    this.update({ offlineReady: true });
  }

  gesture() {
    this.audio.unlock();
  }

  click() {
    this.gesture();
    this.audio.play("click");
  }

  navigate(screen: Screen) {
    this.click();
    this.generation++;
    this.loadGeneration++;
    this.stopHold();
    this.audio.pause(true);
    this.update({
      screen,
      drawer: null,
      busy: false,
      loading: false,
      error: null,
      effects: [],
    });
  }

  selectWorld(world: number) {
    this.update({ world });
    this.navigate("levels");
  }

  async play(id = this.state.progress.lastLevel) {
    if (this.state.loading || !this.state.progress.unlocked.includes(id))
      return;
    const entry = this.state.catalog.find((item) => item.id === id);
    if (!entry) return;
    this.click();
    const generation = ++this.loadGeneration;
    this.update({ loading: true, busy: true, drawer: null, error: null });
    try {
      const level = await loadLevel(entry);
      if (generation !== this.loadGeneration) return;
      this.startLevel(level, false);
    } catch {
      if (generation === this.loadGeneration)
        this.update({ loading: false, busy: false, error: "errors.load" });
    }
  }

  startLevel(level: Level, editorTest: boolean) {
    const boardReady =
      this.state.screen === "game" &&
      this.state.level === level &&
      this.state.boardReady;
    this.generation++;
    this.stopHold();
    this.pendingDrawer = null;
    const game = initialState(level);
    this.aim = game.facing;
    this.update({
      screen: "game",
      level,
      game,
      visual: game,
      drawer: null,
      busy: false,
      loading: false,
      error: null,
      effects: [],
      world: level.world,
      editorTest,
      boardReady,
    });
    if (!editorTest) {
      const progress = structuredClone(this.state.progress);
      progress.lastLevel = level.id;
      progress.statistics.attempts++;
      this.persist(progress);
    }
    this.audio.world(level.theme);
    this.audio.play("mouse-curious");
  }

  async step(
    direction: Direction,
    action: SpecialAction | "walk" = "walk",
  ): Promise<boolean> {
    this.aim = action === "pull" ? OPPOSITE[direction] : direction;
    const { level, game, busy, drawer, screen, progress } = this.state;
    if (
      !level ||
      !game ||
      !this.state.boardReady ||
      busy ||
      drawer ||
      screen !== "game" ||
      game.status !== "playing"
    )
      return false;
    this.gesture();
    const turn = move(
      level,
      game,
      action === "walk" ? direction : `${action}:${direction}`,
    );
    if (!turn.moved) return false;
    const generation = ++this.generation;
    this.update({
      game: turn.state,
      busy: true,
    });
    if (!this.state.editorTest) {
      const next = structuredClone(progress);
      next.statistics.steps += turn.state.moves - game.moves;
      this.persist(next);
    }
    let visual = this.state.visual ?? game;
    for (const frame of turn.frames) {
      if (generation !== this.generation) return false;
      const travel = travelDuration(
        visual,
        frame.state,
        progress.settings.animationSpeed,
        progress.settings.reducedEffects,
      );
      if (!travel && !frame.cues.length) continue;
      this.update({ visual: frame.state, effects: frame.cues });
      if (frame.cues.includes("move")) this.audio.play("move");
      if (travel) await new Promise((resolve) => setTimeout(resolve, travel));
      if (generation !== this.generation) return false;
      frame.cues
        .filter((cue) => cue !== "move")
        .forEach((cue) => this.audio.play(cue));
      if (
        progress.settings.vibration &&
        frame.cues.some((cue) => cue === "cheese" || cue === "lose")
      ) {
        if (Capacitor.isNativePlatform())
          Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
        else navigator.vibrate?.(20);
      }
      const reaction = reactionDuration(
        frame,
        progress.settings.reducedEffects,
      );
      if (reaction)
        await new Promise((resolve) => setTimeout(resolve, reaction));
      visual = frame.state;
    }
    if (generation !== this.generation) return false;
    this.update({ busy: false, visual: turn.state, effects: [] });
    if (turn.state.status === "won") {
      if (!this.state.editorTest)
        this.persist(
          completeLevel(this.state.progress, level, turn.state.moves),
        );
      this.showDrawer("victory");
    } else if (turn.state.status === "lost") this.showDrawer("defeat");
    else if (this.pendingDrawer) {
      const drawer = this.pendingDrawer;
      this.pendingDrawer = null;
      this.showDrawer(drawer);
    }
    if (this.pendingAction && !this.state.drawer) {
      const pending = this.pendingAction;
      this.pendingAction = null;
      await this.step(pending.direction, pending.kind);
    }
    return true;
  }

  private actionAllowed(action: SpecialAction) {
    return action === "pull"
      ? this.state.level?.rules.allowPull
      : this.state.level?.rules.allowJump;
  }

  setActionHeld(action: SpecialAction, held: boolean) {
    if (held) {
      if (
        !this.actionAllowed(action) ||
        this.state.drawer ||
        this.state.game?.status !== "playing"
      )
        return;
      this.movement.clear();
      this.pendingAction = null;
      this.heldAction = action;
      this.actionUsed = false;
    } else if (this.heldAction === action) {
      this.movement.clear();
      this.heldAction = null;
      if (!this.actionUsed) this.performAction(action);
    }
  }

  cancelAction(action: SpecialAction) {
    if (this.heldAction === action) this.heldAction = null;
  }

  performAction(action: SpecialAction, direction?: Direction) {
    if (
      !this.actionAllowed(action) ||
      this.state.drawer ||
      this.state.game?.status !== "playing" ||
      this.state.loading
    )
      return;
    const target =
      direction ?? (action === "pull" ? OPPOSITE[this.aim] : this.aim);
    if (this.state.busy)
      this.pendingAction = { kind: action, direction: target };
    else void this.step(target, action);
  }

  private aimDirection(direction: Direction) {
    this.aim = direction;
    if (!this.heldAction) return false;
    this.actionUsed = true;
    this.performAction(this.heldAction, direction);
    return true;
  }

  tapDirection(direction: Direction) {
    if (!this.aimDirection(direction)) void this.step(direction);
  }

  boardReady() {
    this.update({ boardReady: true });
  }

  restart() {
    if (this.state.level)
      this.startLevel(this.state.level, this.state.editorTest);
  }

  exitGame() {
    this.navigate(this.state.editorTest ? "editor" : "levels");
  }

  showDrawer(drawer: Drawer) {
    if (this.state.busy) {
      this.stopHold();
      if (drawer === "pause" || drawer === "help" || drawer === "settings")
        this.pendingDrawer = drawer;
      return;
    }
    this.pendingDrawer = null;
    this.click();
    this.stopHold();
    this.audio.pause(Boolean(drawer));
    this.update({ drawer });
  }

  closeDrawer() {
    const { drawer, screen, game } = this.state;
    if (drawer === "victory" || drawer === "defeat") return;
    if (screen === "game" && game?.status === "playing" && drawer !== "pause")
      this.showDrawer("pause");
    else this.showDrawer(null);
  }

  settings(value: Partial<Settings>) {
    this.persist({
      ...this.state.progress,
      settings: { ...this.state.progress.settings, ...value },
    });
    this.applySettings();
  }

  resetProgress() {
    const progress = defaultProgress(this.state.progress.settings.language);
    progress.settings = this.state.progress.settings;
    const saved = saveProgress(browserStorage, progress);
    if (saved) saveProgress(browserStorage, progress);
    this.update({
      progress,
      saveWarning: !saved,
      screen: "home",
      drawer: null,
      game: null,
      visual: null,
    });
  }

  setDirection(source: string, direction: Direction | null) {
    if (direction === null) {
      this.movement.set(source, null);
      return;
    }
    if (
      this.state.screen !== "game" ||
      this.state.drawer ||
      this.state.game?.status !== "playing"
    )
      return;
    if (this.heldAction === "pull") {
      this.actionUsed = true;
      this.gesture();
      this.movement.set(source, direction);
      return;
    }
    if (this.aimDirection(direction)) return;
    this.gesture();
    this.movement.set(source, direction);
  }

  stopHold = () => {
    this.movement.clear();
    this.pendingAction = null;
    this.heldAction = null;
  };

  bindInputs() {
    const directions: Record<string, Direction> = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
      w: "up",
      s: "down",
      a: "left",
      d: "right",
    };
    const keydown = (event: KeyboardEvent) => {
      if (
        (event.target as HTMLElement).closest(
          'input, select, textarea, [contenteditable="true"]',
        )
      )
        return;
      if (this.state.screen !== "game") return;
      if (event.key === "Escape") {
        if (this.state.drawer) this.closeDrawer();
        else this.showDrawer("pause");
      }
      const action =
        event.key.toLowerCase() === "x" || event.key === "Shift"
          ? "pull"
          : event.code === "Space" || event.key.toLowerCase() === "b"
            ? "jump"
            : null;
      if (action && !this.state.drawer) {
        event.preventDefault();
        if (!event.repeat) this.setActionHeld(action, true);
        return;
      }
      const direction =
        directions[event.key] ?? directions[event.key.toLowerCase()];
      if (!direction || this.state.drawer) return;
      event.preventDefault();
      if (!event.repeat) this.setDirection(`keyboard:${event.code}`, direction);
    };
    const keyup = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "x" || event.key === "Shift")
        this.setActionHeld("pull", false);
      if (event.code === "Space" || event.key.toLowerCase() === "b")
        this.setActionHeld("jump", false);
      this.setDirection(`keyboard:${event.code}`, null);
    };
    const blur = () => {
      this.stopHold();
      this.audio.pause(true);
      if (
        this.state.screen === "game" &&
        !this.state.drawer &&
        this.state.game?.status === "playing"
      )
        this.showDrawer("pause");
    };
    const visibility = () => {
      this.stopHold();
      if (document.hidden) {
        this.audio.pause(true);
        this.hiddenPaused = true;
        if (
          this.state.screen === "game" &&
          !this.state.drawer &&
          this.state.game?.status === "playing"
        )
          this.showDrawer("pause");
      } else if (this.hiddenPaused) {
        this.hiddenPaused = false;
        if (this.state.screen === "game" && !this.state.drawer)
          this.showDrawer("pause");
      }
    };
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    const nativeListener = Capacitor.isNativePlatform()
      ? App.addListener("backButton", () => {
          if (this.state.drawer) this.closeDrawer();
          else if (this.state.screen === "game") this.showDrawer("pause");
          else this.navigate("home");
        })
      : null;
    return () => {
      this.generation++;
      this.stopHold();
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibility);
      nativeListener?.then((listener) => listener.remove());
    };
  }
}
