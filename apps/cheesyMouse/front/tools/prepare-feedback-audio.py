import argparse
import json
import math
import wave
from array import array
from pathlib import Path

NAMES = ['footstep-a', 'footstep-b', 'mouse-curious', 'mouse-happy', 'mouse-fright', 'cheese', 'key', 'door', 'box', 'switch', 'plate', 'fragile', 'ice', 'portal', 'trap', 'cat', 'fall', 'loop', 'win', 'star', 'unlock', 'click', 'bridge', 'gate']


def prepare(source, additions, target):
    target.mkdir(parents=True, exist_ok=True)
    report = []
    with wave.open(str(source), 'rb') as original:
        assert original.getsampwidth() == 2
        rate = original.getframerate()
        channels = original.getnchannels()
        assert rate % 24000 == 0
        stride = rate // 24000
        for index, name in enumerate(NAMES):
            original.setpos(round(index * 1.2 * rate))
            samples = array('h', original.readframes(round(1.2 * rate)))
            mono = array('h')
            for offset in range(0, len(samples) - channels * stride + 1, channels * stride):
                mono.append(round(sum(samples[offset:offset + channels * stride]) / (channels * stride)))
            peak = max(map(abs, mono), default=0)
            replacement = None
            if peak < 20:
                replacement = {'key': 0, 'ice': 1, 'loop': 2}.get(name)
                if replacement is None:
                    raise ValueError('An effect segment is silent: ' + name)
                with wave.open(str(additions), 'rb') as prior:
                    assert prior.getsampwidth() == 2
                    prior_rate = prior.getframerate()
                    prior_channels = prior.getnchannels()
                    prior.setpos(round(replacement * 2.8 * prior_rate))
                    values = array('h', prior.readframes(round(2.8 * prior_rate)))
                    mono = array('h')
                    frames = len(values) // prior_channels
                    for i in range(round(frames * 24000 / prior_rate)):
                        offset = min(frames - 1, int(i * prior_rate / 24000)) * prior_channels
                        mono.append(round(sum(values[offset:offset + prior_channels]) / prior_channels))
                peak = max(map(abs, mono), default=0)
                if peak < 20:
                    raise ValueError('The replacement effect is silent: ' + name)
            threshold = max(20, peak * 0.018)
            audible = [i for i, sample in enumerate(mono) if abs(sample) > threshold]
            first = max(0, audible[0] - 360)
            last = min(len(mono), audible[-1] + 2400)
            output = mono[first:last]
            gain = 24000 / peak
            output = array('h', (max(-32767, min(32767, round(sample * gain))) for sample in output))
            fade = min(120, len(output) // 4)
            for i in range(fade):
                output[i] = round(output[i] * i / fade)
                output[-i - 1] = round(output[-i - 1] * i / fade)
            with wave.open(str(target / (name + '.wav')), 'wb') as clip:
                clip.setnchannels(1)
                clip.setsampwidth(2)
                clip.setframerate(24000)
                clip.writeframes(output.tobytes())
            report.append({'name': name, 'source': 'additions' if replacement is not None else 'primary', 'sourceStartSeconds': round(replacement * 2.8 if replacement is not None else index * 1.2, 1), 'durationSeconds': round(len(output) / 24000, 4), 'peak': max(map(abs, output)), 'rms': round(math.sqrt(sum(sample * sample for sample in output) / len(output)), 2)})
    (target / 'index.json').write_text(json.dumps(report, indent=2) + '\n')
    print('Exported', len(report), 'verified sound effects at 24 kHz mono.')
    print('Duration range:', min(item['durationSeconds'] for item in report), max(item['durationSeconds'] for item in report))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    parser.add_argument('additions', type=Path)
    parser.add_argument('--output', type=Path, default=Path('public/audio/feedback'))
    options = parser.parse_args()
    prepare(options.source, options.additions, options.output)
