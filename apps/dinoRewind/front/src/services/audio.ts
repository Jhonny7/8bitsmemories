import musicManifest from "./music-manifest.json";
import type { SoundEvent } from "../game/types";

type MusicScene = "menu" | "mission" | "silent";
type MusicPlayback = {
  path: string;
  source: AudioBufferSourceNode;
  gain: GainNode;
  startedAt: number;
  offset: number;
};

let context: AudioContext | undefined;
let effects = 0.65;
let music = 0.35;
let world = 1;
let scene: MusicScene = "menu";
let boss = false;
let voiceAudio: HTMLAudioElement | undefined;
let playback: MusicPlayback | undefined;
let pausedTrack: { path: string; offset: number } | undefined;
let musicLoad: { path: string; controller: AbortController; revision: number } | undefined;
let musicRevision = 0;
let failedTrack: string | undefined;
let visibilityRegistered = false;
const musicBuffers = new Map<string, AudioBuffer>();

function selectedTrack(): string | undefined {
  if (scene === "silent") return undefined;
  if (scene === "menu") return musicManifest.menu;
  if (boss) return musicManifest.boss;
  return (musicManifest.worlds as Record<string, string>)[String(world)];
}

function playableTrack(): string | undefined {
  return context?.state === "running" && music > 0 && !document.hidden ? selectedTrack() : undefined;
}

function cancelMusicLoad(): void {
  if (!musicLoad) return;
  musicRevision++;
  musicLoad.controller.abort();
  musicLoad = undefined;
}

function stopMusic(preservePosition: boolean): void {
  if (!playback || !context) return;
  const current = playback;
  playback = undefined;
  pausedTrack = preservePosition ? {
    path: current.path,
    offset: (current.offset + context.currentTime - current.startedAt) % current.source.buffer!.duration
  } : undefined;
  const at = context.currentTime;
  current.gain.gain.cancelScheduledValues(at);
  current.gain.gain.setValueAtTime(current.gain.gain.value, at);
  current.gain.gain.linearRampToValueAtTime(0, at + 0.16);
  current.source.stop(at + 0.17);
}

async function loadMusic(path: string, controller: AbortController): Promise<AudioBuffer> {
  const cached = musicBuffers.get(path);
  if (cached) {
    musicBuffers.delete(path);
    musicBuffers.set(path, cached);
    return cached;
  }
  const response = await fetch(`${import.meta.env.BASE_URL}${path}`, { signal: controller.signal });
  if (!response.ok) throw new Error("MUSIC_LOAD_FAILED");
  const buffer = await context!.decodeAudioData(await response.arrayBuffer());
  if (controller.signal.aborted) throw new DOMException("Music request cancelled", "AbortError");
  musicBuffers.set(path, buffer);
  while (musicBuffers.size > 2) musicBuffers.delete(musicBuffers.keys().next().value!);
  return buffer;
}

function updateMusic(): void {
  const path = playableTrack();
  if (!path) {
    cancelMusicLoad();
    stopMusic(true);
    return;
  }
  if (playback?.path === path || musicLoad?.path === path || failedTrack === path) return;
  cancelMusicLoad();
  stopMusic(false);
  const controller = new AbortController();
  const revision = ++musicRevision;
  musicLoad = { path, controller, revision };
  void loadMusic(path, controller).then((buffer) => {
    if (!context || revision !== musicRevision || playableTrack() !== path) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const at = context.currentTime;
    const offset = pausedTrack?.path === path ? pausedTrack.offset % buffer.duration : 0;
    pausedTrack = undefined;
    source.buffer = buffer;
    source.loop = true;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(music, at + 0.2);
    source.connect(gain);
    gain.connect(context.destination);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    source.start(at, offset);
    playback = { path, source, gain, startedAt: at, offset };
  }).catch(() => {
    if (revision === musicRevision && !controller.signal.aborted) failedTrack = path;
  }).finally(() => {
    if (musicLoad?.revision === revision) musicLoad = undefined;
  });
}

function tone(frequency: number, duration: number, volume: number, type: OscillatorType = "square", destination?: number, delay = 0) {
  if (!context || context.state !== "running" || volume <= 0) return;
  const at = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(Math.max(15, frequency), at);
  if (destination) oscillator.frequency.exponentialRampToValueAtTime(Math.max(15, destination), at + duration);
  gain.gain.setValueAtTime(0.001, at);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume * 0.11), at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.01);
  oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
}

function noise(duration: number, volume: number, frequency: number, highpass = false) {
  if (!context || context.state !== "running" || volume <= 0) return;
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let index = 0; index < channel.length; index++) channel[index] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = highpass ? "highpass" : "lowpass";
  filter.frequency.setValueAtTime(frequency, context.currentTime);
  filter.frequency.exponentialRampToValueAtTime(highpass ? frequency : frequency * 0.25, context.currentTime + duration);
  gain.gain.setValueAtTime(volume * 0.12, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  source.start();
  source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
}

function midi(note: number) {
  return 440 * 2 ** ((note - 69) / 12);
}

export async function unlockAudio(): Promise<void> {
  try {
    const Audio = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Audio) return;
    if (!context) {
      context = new Audio();
      context.addEventListener("statechange", updateMusic);
    }
    if (context.state === "suspended") await context.resume();
    if (!visibilityRegistered) {
      visibilityRegistered = true;
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) failedTrack = undefined;
        updateMusic();
      });
    }
    failedTrack = undefined;
    updateMusic();
  } catch {
    return;
  }
}

export function setAudioPreferences(preferences: { music: number; effects: number }): void {
  music = Number.isFinite(preferences.music) ? Math.max(0, Math.min(1, preferences.music)) : 0;
  effects = Number.isFinite(preferences.effects) ? Math.max(0, Math.min(1, preferences.effects)) : 0;
  if (voiceAudio) voiceAudio.volume = effects;
  if (playback && context && music > 0) {
    const at = context.currentTime;
    playback.gain.gain.cancelScheduledValues(at);
    playback.gain.gain.setValueAtTime(playback.gain.gain.value, at);
    playback.gain.gain.linearRampToValueAtTime(music, at + 0.08);
  }
  failedTrack = undefined;
  updateMusic();
}

export function playVoice(): void {
  voiceAudio?.pause();
  voiceAudio = new Audio(`${import.meta.env.BASE_URL}audio/voices.mp3`);
  voiceAudio.volume = effects;
  void voiceAudio.play().catch(() => undefined);
}

export function stopVoice(): void {
  voiceAudio?.pause();
  voiceAudio = undefined;
}

export function playSound(event: SoundEvent): void {
  if (event === "roar") {
    tone(98, 0.85, effects * 0.8, "sawtooth", 32);
    tone(145, 0.78, effects * 0.45, "triangle", 44, 0.03);
    noise(0.82, effects * 1.8, 1100);
    return;
  }
  if (event === "win") {
    [0, 4, 7, 12].forEach((note, index) => tone(midi(60 + note), 0.35, effects * 0.7, "triangle", undefined, index * 0.12));
    return;
  }
  if (event === "lose") {
    [0, -2, -5, -12].forEach((note, index) => tone(midi(57 + note), 0.28, effects * 0.65, "triangle", undefined, index * 0.14));
    return;
  }
  const notes: Record<Exclude<SoundEvent, "roar" | "win" | "lose">, [number, number, number]> = {
    jump: [190, 0.16, 590], attack: [130, 0.13, 45], break: [115, 0.22, 32], hurt: [250, 0.2, 60],
    fossil: [900, 0.16, 1500], clock: [650, 0.15, 1150], switch: [300, 0.15, 600],
    power: [130, 0.45, 1100], step: [80, 0.035, 50], warning: [800, 0.2, 400]
  };
  const [frequency, duration, end] = notes[event];
  tone(frequency, duration, effects, "square", end);
  if (event === "attack" || event === "hurt" || event === "break") noise(0.09, effects * 0.45, event === "break" ? 900 : 1600);
}

export function setMusicScene(nextScene: MusicScene, nextWorld = 1, bossActive = false): void {
  const previousTrack = selectedTrack();
  world = Number.isFinite(nextWorld) ? Math.max(1, Math.min(16, Math.floor(nextWorld))) : 1;
  scene = nextScene;
  boss = bossActive;
  if (selectedTrack() !== previousTrack) {
    failedTrack = undefined;
    updateMusic();
  }
}
