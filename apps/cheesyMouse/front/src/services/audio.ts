import type { Cue, Level } from "../../../shared/types";
import type { Settings } from "../models/storage";

export type SoundCue = Cue | "mouse-curious";
const FILES = [
  "footstep-a",
  "footstep-b",
  "mouse-curious",
  "mouse-happy",
  "mouse-fright",
  "cheese",
  "key",
  "door",
  "box",
  "switch",
  "plate",
  "fragile",
  "ice",
  "portal",
  "trap",
  "cat",
  "fall",
  "loop",
  "win",
  "star",
  "unlock",
  "click",
  "bridge",
  "gate",
] as const;
type SoundFile = (typeof FILES)[number];

export class GameAudio {
  private context: AudioContext | null = null;
  private buffers = new Map<SoundFile, Promise<AudioBuffer | null>>();
  private music: HTMLAudioElement | null = null;
  private theme: string | null = null;
  private settings: Settings | null = null;
  private paused = true;
  private stepIndex = 0;
  private lastSqueak = -Infinity;
  private lastPlayed = new Map<SoundFile, number>();
  private active = new Set<AudioBufferSourceNode>();
  private revision = 0;

  configure(settings: Settings) {
    this.settings = settings;
    if (settings.muted || settings.effects === 0) this.stopEffects();
    if (this.music) {
      this.music.volume = settings.muted ? 0 : settings.music;
      if (settings.muted || settings.music === 0 || this.paused)
        this.music.pause();
      else this.music.play().catch(() => undefined);
    }
  }

  unlock() {
    if (!this.context) {
      try {
        this.context = new AudioContext();
        FILES.forEach((file) => {
          void this.load(file);
        });
      } catch {
        return;
      }
    }
    if (this.context.state === "suspended")
      this.context.resume().catch(() => undefined);
  }

  private load(file: SoundFile): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(file);
    if (cached) return cached;
    const promise = (async () => {
      try {
        const response = await fetch(
          `${import.meta.env.BASE_URL}audio/feedback/${file}.wav`,
        );
        if (!response.ok || !this.context) return null;
        return await this.context.decodeAudioData(await response.arrayBuffer());
      } catch {
        return null;
      }
    })();
    this.buffers.set(file, promise);
    promise.then((buffer) => {
      if (!buffer) this.buffers.delete(file);
    });
    return promise;
  }

  world(theme: Level["theme"]) {
    if (this.theme !== theme) {
      this.music?.pause();
      this.theme = theme;
      this.music = new Audio(`${import.meta.env.BASE_URL}audio/${theme}.wav`);
      this.music.loop = true;
    }
    this.paused = false;
    if (this.settings) this.configure(this.settings);
  }

  pause(paused: boolean) {
    this.paused = paused;
    if (paused) this.stopEffects();
    if (this.settings) this.configure(this.settings);
  }

  private stopEffects() {
    this.revision++;
    for (const source of this.active) {
      try {
        source.stop();
      } catch {
        continue;
      }
    }
    this.active.clear();
  }

  async play(cue: SoundCue) {
    if (
      !this.context ||
      !this.settings ||
      this.settings.muted ||
      !this.settings.effects
    )
      return;
    const file: SoundFile =
      cue === "move"
        ? this.stepIndex++ % 2
          ? "footstep-b"
          : "footstep-a"
        : cue === "lose"
          ? "mouse-fright"
          : cue;
    const now = performance.now();
    if (
      now - (this.lastPlayed.get(file) ?? -Infinity) <
      (cue === "move" ? 55 : 100)
    )
      return;
    this.lastPlayed.set(file, now);
    const revision = this.revision;
    const buffer = await this.load(file);
    if (
      revision !== this.revision ||
      !buffer ||
      !this.context ||
      !this.settings ||
      this.settings.muted ||
      !this.settings.effects
    )
      return;
    if (this.paused && cue !== "click") return;
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    gain.gain.value = this.settings.effects * (cue === "move" ? 0.3 : 0.7);
    source.connect(gain).connect(this.context.destination);
    this.active.add(source);
    source.start();
    source.onended = () => {
      this.active.delete(source);
      source.disconnect();
      gain.disconnect();
    };
    if (cue === "cheese" && now - this.lastSqueak >= 900) {
      this.lastSqueak = now;
      void this.playMouseHappy();
    }
  }

  private async playMouseHappy() {
    const revision = this.revision;
    const buffer = await this.load("mouse-happy");
    if (
      revision !== this.revision ||
      !buffer ||
      !this.context ||
      !this.settings ||
      this.settings.muted ||
      !this.settings.effects ||
      this.paused
    )
      return;
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    gain.gain.value = this.settings.effects * 0.4;
    source.connect(gain).connect(this.context.destination);
    this.active.add(source);
    source.start(this.context.currentTime + 0.08);
    source.onended = () => {
      this.active.delete(source);
      source.disconnect();
      gain.disconnect();
    };
  }
}
