import array
import audioop
import json
import wave
from pathlib import Path

root = Path(__file__).resolve().parent.parent
sources = json.loads((root / 'artifacts/audio/sources.json').read_text())
destination = root / 'public/audio'
destination.mkdir(parents=True, exist_ok=True)

for name, definition in sources.items():
    source = root / 'artifacts/audio' / definition['name']
    with wave.open(str(source), 'rb') as recording:
        width = recording.getsampwidth()
        rate = recording.getframerate()
        channels = recording.getnchannels()
        data = recording.readframes(recording.getnframes())
    if width != 2 or channels not in (1, 2):
        raise ValueError('Unsupported original recording format')
    if channels == 2:
        data = audioop.tomono(data, width, 0.5, 0.5)
    data, state = audioop.ratecv(data, width, 1, rate, 24000, None)
    if definition['kind'] in ('effect', 'effects'):
        peak = audioop.max(data, width)
        if peak:
            data = audioop.mul(data, width, 18000 / peak)
    elif definition['kind'] == 'ambient':
        peak = audioop.max(data, width)
        rms = audioop.rms(data, width)
        if peak and rms:
            data = audioop.mul(data, width, min(12, 1000 / rms, 8000 / peak))
    samples = array.array('h', data)
    fade = min(240, len(samples) // 10)
    for index in range(fade):
        scale = index / fade
        samples[index] = int(samples[index] * scale)
        samples[-index - 1] = int(samples[-index - 1] * scale)
    output = destination / (name + '.wav')
    with wave.open(str(output), 'wb') as target:
        target.setnchannels(1)
        target.setsampwidth(2)
        target.setframerate(24000)
        target.writeframes(samples.tobytes())
    print(name + ': ' + str(output.stat().st_size) + ' bytes')
