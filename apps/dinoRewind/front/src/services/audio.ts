import type { SoundEvent } from "../game/types";

type Composition = { root: number; tempo: number; scale: number[]; melody: number[]; bass: number[]; wave: OscillatorType };

const compositions: Composition[] = [
  { root: 48, tempo: 112, scale: [0, 2, 4, 7, 9], melody: [0, -1, 2, 3, 4, -1, 3, 2, 0, 1, 2, -1, 3, 2, 1, -1], bass: [0, 0, -5, -5], wave: "triangle" },
  { root: 50, tempo: 102, scale: [0, 2, 3, 7, 10], melody: [0, 2, -1, 4, 3, 2, -1, 1, 0, -1, 3, 2, 4, -1, 2, 1], bass: [0, -2, -5, -2], wave: "sine" },
  { root: 45, tempo: 116, scale: [0, 2, 3, 5, 7], melody: [0, 0, 3, -1, 2, 4, 3, -1, 1, 1, 4, 2, 3, -1, 1, 0], bass: [0, -3, -5, 0], wave: "triangle" },
  { root: 47, tempo: 124, scale: [0, 1, 3, 7, 8], melody: [0, 3, 2, 4, -1, 2, 1, 0, 0, 4, 3, 2, -1, 3, 1, -1], bass: [0, -1, -5, -1], wave: "square" },
  { root: 43, tempo: 106, scale: [0, 2, 5, 7, 9], melody: [0, -1, 1, 3, -1, 4, 2, 1, 0, 2, 3, -1, 4, 3, -1, 1], bass: [0, -5, -3, -5], wave: "triangle" },
  { root: 44, tempo: 130, scale: [0, 1, 4, 5, 7], melody: [0, 1, 0, 3, 4, -1, 3, 1, 0, 1, 4, 3, -1, 1, 0, -1], bass: [0, 0, -1, -5], wave: "square" },
  { root: 46, tempo: 122, scale: [0, 2, 3, 5, 9], melody: [0, 2, 4, 2, 1, -1, 3, 1, 0, 2, 3, 4, 2, -1, 1, -1], bass: [0, -3, -2, -5], wave: "triangle" },
  { root: 48, tempo: 118, scale: [0, 2, 4, 5, 7, 9], melody: [0, 2, 4, -1, 5, 4, 2, 1, 0, 3, 5, 4, 2, 1, 2, -1], bass: [0, -5, -3, -5], wave: "triangle" },
  { root: 49, tempo: 138, scale: [0, 2, 3, 7, 9], melody: [0, 3, 0, 2, 4, 3, 2, -1, 1, 4, 1, 3, 4, 2, 1, -1], bass: [0, -2, -3, -5], wave: "square" },
  { root: 42, tempo: 146, scale: [0, 1, 3, 5, 7], melody: [0, 0, 1, 4, 3, 1, 0, -1, 0, 3, 4, 3, 1, 0, 1, -1], bass: [0, -1, -3, -5], wave: "square" },
  { root: 52, tempo: 100, scale: [0, 2, 4, 7, 11], melody: [0, 2, -1, 3, 4, -1, 2, 1, 0, -1, 1, 2, 4, 3, 2, -1], bass: [0, -5, -4, -5], wave: "sine" },
  { root: 50, tempo: 126, scale: [0, 2, 3, 5, 7, 10], melody: [0, 3, 2, 5, -1, 4, 2, 1, 0, 2, 4, 3, 5, -1, 2, 0], bass: [0, -3, -5, -2], wave: "triangle" },
  { root: 47, tempo: 92, scale: [0, 2, 4, 6, 7, 9], melody: [0, -1, 3, 4, -1, 5, 4, 2, 0, 2, -1, 4, 5, 3, 2, -1], bass: [0, -5, -2, -5], wave: "sine" }
];

let context: AudioContext | undefined;
let effects = 0.65;
let music = 0.35;
let musicTimer: ReturnType<typeof setTimeout> | undefined;
let beat = 0;
let world = 1;
let scene: "menu" | "mission" | "silent" = "menu";
let boss = false;
let voiceAudio: HTMLAudioElement | undefined;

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

function tick() {
  const composition = compositions[(world - 1) % compositions.length];
  const tempo = scene === "menu" ? 106 : composition.tempo + (boss ? 20 : 0);
  const duration = 60 / tempo / 2;
  if (scene !== "silent" && !document.hidden) {
    const melody = scene === "menu" ? compositions[0] : composition;
    const degree = melody.melody[beat % melody.melody.length];
    if (degree >= 0) tone(midi(melody.root + 12 + melody.scale[degree]), duration * 0.85, music * 0.36, melody.wave);
    if (beat % 4 === 0) tone(midi(melody.root - 12 + melody.bass[Math.floor(beat / 4) % 4]), duration * 2.8, music * 0.45, "triangle");
    if (scene === "mission" && beat % 2 === 0) noise(0.035, music * 0.18, 4200, true);
    if (scene === "mission" && beat % 4 === 0) tone(105, 0.1, music * 0.35, "sine", 35);
    if (boss && beat % 2 === 1) tone(midi(composition.root - 12), 0.09, music * 0.3, "sawtooth");
    beat++;
  }
  musicTimer = setTimeout(tick, duration * 1000);
}

export async function unlockAudio(): Promise<void> {
  try {
    const Audio = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Audio) return;
    context ??= new Audio();
    if (context.state === "suspended") await context.resume();
    if (!musicTimer) tick();
  } catch {
    return;
  }
}

export function setAudioPreferences(preferences: { music: number; effects: number }): void {
  music = Math.max(0, Math.min(1, preferences.music));
  effects = Math.max(0, Math.min(1, preferences.effects));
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

export function setMusicScene(nextScene: "menu" | "mission" | "silent", nextWorld = 1, bossActive = false): void {
  const targetWorld = Math.max(1, Math.min(16, Math.floor(nextWorld)));
  if (scene !== nextScene || world !== targetWorld || boss !== bossActive) beat = 0;
  scene = nextScene;
  world = targetWorld;
  boss = bossActive;
}
