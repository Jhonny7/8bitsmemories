import type { Preferences } from "../models/domain";

type Cue = { start: number; duration: number; file?: string };
type Manifest = { file: string; music?: string; ambience?: Record<string, string>; cues: Record<string, Cue> };

let context: AudioContext | null = null;
let buffer: AudioBuffer | null = null;
let manifest: Manifest | null = null;
let pending: Promise<void> | null = null;
const cueBuffers = new Map<string, AudioBuffer>();
const loadingBuffers = new Map<string, Promise<AudioBuffer>>();
let music: HTMLAudioElement | null = null;
let ambience: HTMLAudioElement | null = null;
let stage: string | null = null;
let unlocked = false;
let listenersAttached = false;
let preferences: Pick<Preferences, "soundVolume" | "musicVolume"> = { soundVolume: 0.75, musicVolume: 0.35 };

export function configureAudio(next: Pick<Preferences, "soundVolume" | "musicVolume">): void {
  preferences = next;
  if (music) music.volume = preferences.musicVolume;
  if (ambience) ambience.volume = preferences.soundVolume * 0.38;
}

export async function unlockAudio(): Promise<void> {
  context ??= new AudioContext();
  await context.resume();
  unlocked = true;
  if (!listenersAttached) {
    listenersAttached = true;
    const suspend = () => {
      if (document.hidden) {
        void context?.suspend();
        music?.pause();
        ambience?.pause();
      } else if (unlocked) {
        void context?.resume();
        void music?.play().catch(() => undefined);
        void ambience?.play().catch(() => undefined);
      }
    };
    document.addEventListener("visibilitychange", suspend);
    window.addEventListener("plop:app-state", (event) => {
      const active = (event as CustomEvent<{ isActive: boolean }>).detail?.isActive;
      if (!active) {
        void context?.suspend();
        music?.pause();
        ambience?.pause();
      } else if (unlocked) {
        void context?.resume();
        void music?.play().catch(() => undefined);
        void ambience?.play().catch(() => undefined);
      }
    });
  }
  if (buffer) {
    void music?.play().catch(() => undefined);
    return;
  }
  pending ??= (async () => {
    const response = await fetch(`${import.meta.env.BASE_URL}audio/manifest.json`);
    if (!response.ok) throw new Error("AUDIO_UNAVAILABLE");
    manifest = await response.json() as Manifest;
    const audio = await fetch(`${import.meta.env.BASE_URL}audio/${manifest.file}`);
    if (!audio.ok) throw new Error("AUDIO_UNAVAILABLE");
    buffer = await context!.decodeAudioData(await audio.arrayBuffer());
    cueBuffers.set(manifest.file, buffer);
    if (manifest.music && !music) {
      music = new Audio(`${import.meta.env.BASE_URL}audio/${manifest.music}`);
      music.loop = true;
      music.volume = preferences.musicVolume;
      void music.play().catch(() => undefined);
    }
    if (stage) setAmbience(stage);
  })().catch(() => {
    pending = null;
  });
  await pending;
}

export function playSound(key: string): void {
  if (!context || context.state !== "running" || !buffer || !manifest || preferences.soundVolume === 0) return;
  const cue = manifest.cues[key];
  if (!cue) return;
  const cueFile = cue.file || manifest.file;
  const cueBuffer = cueBuffers.get(cueFile);
  if (!cueBuffer) {
    if (!loadingBuffers.has(cueFile)) loadingBuffers.set(cueFile, fetch(`${import.meta.env.BASE_URL}audio/${cueFile}`).then((response) => response.arrayBuffer()).then((bytes) => context!.decodeAudioData(bytes)));
    void loadingBuffers.get(cueFile)!.then((decoded) => {
      cueBuffers.set(cueFile, decoded);
      loadingBuffers.delete(cueFile);
      playSound(key);
    }).catch(() => loadingBuffers.delete(cueFile));
    return;
  }
  const gain = context.createGain();
  const source = context.createBufferSource();
  gain.gain.value = preferences.soundVolume;
  source.buffer = cueBuffer;
  source.connect(gain);
  gain.connect(context.destination);
  if (cueBuffer.duration <= cue.start) return;
  source.start(0, cue.start, Math.min(cue.duration, cueBuffer.duration - cue.start));
  source.addEventListener("ended", () => {
    source.disconnect();
    gain.disconnect();
  }, { once: true });
}

export function setAmbience(scenarioId: string | null): void {
  stage = scenarioId;
  ambience?.pause();
  ambience = null;
  const file = scenarioId && manifest?.ambience?.[scenarioId];
  if (!file || !unlocked) return;
  ambience = new Audio(`${import.meta.env.BASE_URL}audio/${file}`);
  ambience.loop = true;
  ambience.volume = preferences.soundVolume * 0.38;
  void ambience.play().catch(() => undefined);
}

export function birdSound(id: string): void {
  playSound(id === "seagull" ? "gull" : id === "crow" ? "raven" : id);
}
