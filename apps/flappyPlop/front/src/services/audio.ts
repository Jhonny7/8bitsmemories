import type { Preferences } from "../models/domain";

type Cue = { start: number; duration: number; file?: string };
type Manifest = { file: string; music?: string; ambience?: Record<string, string>; cues: Record<string, Cue> };

let context: AudioContext | null = null;
let buffer: AudioBuffer | null = null;
let manifest: Manifest | null = null;
let pending: Promise<void> | null = null;
let musicLoading: Promise<void> | null = null;
let ambienceVersion = 0;
const cueBuffers = new Map<string, AudioBuffer>();
const loadingBuffers = new Map<string, Promise<AudioBuffer>>();
let musicSource: AudioBufferSourceNode | null = null;
let musicGain: GainNode | null = null;
let ambienceSource: AudioBufferSourceNode | null = null;
let ambienceGain: GainNode | null = null;
let stage: string | null = null;
let unlocked = false;
let listenersAttached = false;
let startupCuePlayed = false;
let preferences: Pick<Preferences, "soundVolume" | "musicVolume"> = { soundVolume: 0.75, musicVolume: 0.35 };

function loadBuffer(file: string): Promise<AudioBuffer> {
  const cached = cueBuffers.get(file);
  if (cached) return Promise.resolve(cached);
  const existing = loadingBuffers.get(file);
  if (existing) return existing;
  const loading = fetch(`${import.meta.env.BASE_URL}audio/${file}`)
    .then((response) => {
      if (!response.ok) throw new Error("AUDIO_UNAVAILABLE");
      return response.arrayBuffer();
    })
    .then((audio) => context!.decodeAudioData(audio))
    .then((decoded) => {
      cueBuffers.set(file, decoded);
      return decoded;
    })
    .finally(() => loadingBuffers.delete(file));
  loadingBuffers.set(file, loading);
  return loading;
}

function stopAmbience(): void {
  if (!ambienceSource) return;
  ambienceSource.stop();
  ambienceSource.disconnect();
  ambienceGain?.disconnect();
  ambienceSource = null;
  ambienceGain = null;
}

function startAmbience(): void {
  const version = ambienceVersion;
  const file = stage && manifest?.ambience?.[stage];
  if (!file || !context || !unlocked) return;
  void loadBuffer(file).then((audio) => {
    if (version !== ambienceVersion || !context || !unlocked) return;
    stopAmbience();
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = audio;
    source.loop = true;
    gain.gain.value = preferences.soundVolume * 0.38;
    source.connect(gain);
    gain.connect(context.destination);
    source.start();
    ambienceSource = source;
    ambienceGain = gain;
  }).catch(() => undefined);
}

function startMusic(): Promise<void> {
  if (musicSource || !manifest?.music || !context || !unlocked) return Promise.resolve();
  if (musicLoading) return musicLoading;
  musicLoading = loadBuffer(manifest.music).then((audio) => {
    if (musicSource || !context || !unlocked) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = audio;
    source.loop = true;
    gain.gain.value = preferences.musicVolume;
    source.connect(gain);
    gain.connect(context.destination);
    source.start();
    musicSource = source;
    musicGain = gain;
  }).catch(() => undefined).finally(() => {
    musicLoading = null;
  });
  return musicLoading;
}

function startBackgroundAudio(): void {
  void startMusic();
  startAmbience();
}

export function configureAudio(next: Pick<Preferences, "soundVolume" | "musicVolume">): void {
  preferences = next;
  if (musicGain && context) musicGain.gain.setTargetAtTime(preferences.musicVolume, context.currentTime, 0.015);
  if (ambienceGain && context) ambienceGain.gain.setTargetAtTime(preferences.soundVolume * 0.38, context.currentTime, 0.015);
}

export async function unlockAudio(): Promise<void> {
  context ??= new AudioContext();
  const resume = context.resume();
  unlocked = true;
  if (!listenersAttached) {
    listenersAttached = true;
    const suspend = () => {
      if (document.hidden) void context?.suspend();
      else if (unlocked) {
        void context?.resume();
        startBackgroundAudio();
      }
    };
    document.addEventListener("visibilitychange", suspend);
    window.addEventListener("plop:app-state", (event) => {
      const active = (event as CustomEvent<{ isActive: boolean }>).detail?.isActive;
      if (!active) void context?.suspend();
      else if (unlocked) {
        void context?.resume();
        startBackgroundAudio();
      }
    });
  }
  await resume;
  if (buffer) {
    startBackgroundAudio();
    return;
  }
  pending ??= (async () => {
    const response = await fetch(`${import.meta.env.BASE_URL}audio/manifest.json`);
    if (!response.ok) throw new Error("AUDIO_UNAVAILABLE");
    manifest = await response.json() as Manifest;
    buffer = await loadBuffer(manifest.file);
    startBackgroundAudio();
  })().catch(() => {
    pending = null;
  });
  await pending;
}

export async function startAppAudio(): Promise<void> {
  await unlockAudio();
  if (startupCuePlayed || preferences.soundVolume === 0 || context?.state !== "running" || !buffer || !manifest) return;
  startupCuePlayed = true;
  playSound("menu");
}

export function playSound(key: string): void {
  if (!context || context.state !== "running" || !buffer || !manifest || preferences.soundVolume === 0) return;
  const cue = manifest.cues[key];
  if (!cue) return;
  const cueFile = cue.file || manifest.file;
  const cueBuffer = cueBuffers.get(cueFile);
  if (!cueBuffer) {
    void loadBuffer(cueFile).then(() => playSound(key)).catch(() => undefined);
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
  ambienceVersion += 1;
  stopAmbience();
  startAmbience();
}

export function birdSound(id: string): void {
  playSound(id === "seagull" ? "gull" : id === "crow" ? "raven" : id);
}
