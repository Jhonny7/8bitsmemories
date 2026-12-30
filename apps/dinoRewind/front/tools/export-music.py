import json
import math
import subprocess
import wave
from pathlib import Path

import imageio_ffmpeg
import numpy as np


ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "artifacts" / "audio"
RENDERED = ARTIFACTS / "rendered"
PUBLIC = ROOT / "public" / "audio" / "music"
RATE = 32000


def frequency(note):
    return 440 * 2 ** ((note - 69) / 12)


def save(name, samples, rate):
    peak = np.max(np.abs(samples))
    samples = samples * (0.72 / max(0.001, peak))
    target = RENDERED / f"{name}.wav"
    with wave.open(str(target), "wb") as output:
        output.setnchannels(2)
        output.setsampwidth(2)
        output.setframerate(rate)
        output.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
    subprocess.run([
        imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-y", "-i", str(target),
        "-codec:a", "libmp3lame", "-q:a", "2", str(PUBLIC / f"{name}.mp3"),
    ], check=True)
    return {"file": f"audio/music/{name}.mp3", "duration": round(len(samples) / rate, 3), "peakDb": round(20 * math.log10(np.max(np.abs(samples))), 2)}


def reorchestrate(track):
    step = 60 / track["tempo"] / 2
    size = round(step * 128 * RATE)
    mix = np.zeros((size, 2), dtype=np.float64)

    def add(signal, at, volume, pan=0):
        indices = (np.arange(len(signal)) + round(at * RATE)) % size
        np.add.at(mix[:, 0], indices, signal * volume * math.sqrt((1 - pan) / 2))
        np.add.at(mix[:, 1], indices, signal * volume * math.sqrt((1 + pan) / 2))

    def instrument(hz, duration, kind):
        t = np.arange(round(duration * RATE)) / RATE
        attack = np.minimum(1, t / 0.008)
        release = np.minimum(1, np.maximum(0, duration - t) / 0.05)
        if kind == "bass":
            signal = np.sin(2 * np.pi * hz * t) + 0.18 * np.sin(4 * np.pi * hz * t)
            envelope = np.exp(-t * 3.5)
        elif kind == "flute":
            phase = 2 * np.pi * hz * t + 0.025 * np.sin(2 * np.pi * 5 * t)
            signal = np.sin(phase) + 0.19 * np.sin(phase * 2) + 0.045 * np.sin(phase * 3)
            envelope = np.exp(-t * 2.6)
        else:
            ratios = [1, 2.76, 5.4] if kind == "glass" else [1, 3.17, 6.1]
            signal = sum(level * np.sin(2 * np.pi * hz * ratio * t) * np.exp(-t * decay) for level, ratio, decay in zip([1, 0.25, 0.08], ratios, [3.8, 11, 22]))
            envelope = np.exp(-t * 1.2)
        return signal * attack * release * envelope

    for beat in range(128):
        at = beat * step
        degree = track["melody"][beat % len(track["melody"]) ]
        if degree >= 0:
            note = track["root"] + 12 + track["scale"][degree]
            lead = instrument(frequency(note), step * 1.7, track["timbre"])
            add(lead, at, 0.2, -0.12)
            add(lead, at + step * 1.5, 0.045, 0.55)
        if beat % 4 == 0:
            note = track["root"] - 12 + track["bass"][(beat // 4) % 4]
            add(instrument(frequency(note), step * 3.5, "bass"), at, 0.23)
            t = np.arange(round(0.25 * RATE)) / RATE
            phase = 2 * np.pi * (43 * t + 52 * (1 - np.exp(-t * 18)) / 18)
            drum = np.sin(phase) * np.minimum(1, t / 0.004) * np.exp(-t * 21)
            add(drum, at, 0.18)
        if beat % 4 == 2:
            t = np.arange(round(0.13 * RATE)) / RATE
            wood = (np.sin(2 * np.pi * 185 * t) + 0.4 * np.sin(2 * np.pi * 397 * t)) * np.minimum(1, t / 0.003) * np.exp(-t * 47)
            add(wood, at, 0.08, 0.35)
    return mix


def main():
    RENDERED.mkdir(parents=True, exist_ok=True)
    PUBLIC.mkdir(parents=True, exist_ok=True)
    report = {"sources": "Aquatic music: Sound original. Other tracks: instrument edits of DinoRewind's existing procedural note sequences.", "tracks": {}}
    source = ARTIFACTS / "originals" / "music-64s-c812621e785c.wav"
    with wave.open(str(source)) as audio:
        rate = audio.getframerate()
        samples = np.frombuffer(audio.readframes(audio.getnframes()), dtype="<i2").astype(np.float64).reshape(-1, 2) / 32768
    fade = round(rate * 1.25)
    ramp = np.linspace(0, 1, fade)[:, None]
    seam = samples[-fade:] * np.sqrt(1 - ramp) + samples[:fade] * np.sqrt(ramp)
    loop = np.concatenate([samples[fade:-fade], seam])
    report["tracks"]["tidal-memory"] = save("tidal-memory", loop, rate)
    compositions = json.loads((ARTIFACTS / "legacy-compositions.json").read_text())
    for name, track in compositions["tracks"].items():
        report["tracks"][name] = save(name, reorchestrate(track), RATE)
    (ARTIFACTS / "manifest.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report["tracks"], indent=2))


if __name__ == "__main__":
    main()
