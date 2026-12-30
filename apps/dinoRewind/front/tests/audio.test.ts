import assert from "node:assert/strict";
import test from "node:test";
import { statSync } from "node:fs";
import { resolve } from "node:path";
import musicManifest from "../src/services/music-manifest.json";
import { setAudioPreferences, setMusicScene, unlockAudio } from "../src/services/audio";

test("music manifest covers every world with local tracks", () => {
  assert.equal(Object.keys(musicManifest.worlds).length, 16);
  for (let world = 1; world <= 16; world++) {
    assert.match((musicManifest.worlds as Record<string, string>)[String(world)], /^audio\/music\/[a-z-]+\.mp3$/);
  }
  assert.notEqual(musicManifest.menu, musicManifest.boss);
});

test("all seven configured music recordings exist in public assets", () => {
  const paths = new Set([musicManifest.menu, musicManifest.boss, ...Object.values(musicManifest.worlds)]);
  assert.equal(paths.size, 7);
  for (const path of paths) {
    assert.match(path, /^audio\/music\/[a-z-]+\.mp3$/);
    const recording = statSync(resolve("public", path));
    assert.ok(recording.isFile() && recording.size > 1024, path);
  }
});

test("recorded music handles scene changes, cancellation, mute, visibility and failed loads", async () => {
  const savedWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const savedDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const savedFetch = globalThis.fetch;
  const documentEvents = new EventTarget();
  let hidden = false;
  let currentTime = 10;
  const started: Array<{ source: FakeSource; offset: number }> = [];
  const requests: Array<{ path: string; signal: AbortSignal; complete: (ok?: boolean) => void }> = [];

  class FakeParam {
    value = 0;
    ramps: Array<{ value: number; time: number }> = [];
    cancelScheduledValues() {}
    setValueAtTime(value: number) { this.value = value; }
    linearRampToValueAtTime(value: number, time: number) {
      this.value = value;
      this.ramps.push({ value, time });
    }
  }

  class FakeSource {
    buffer: { duration: number } | null = null;
    loop = false;
    stopped = false;
    disconnected = false;
    output: FakeParam | undefined;
    stopAt: number | undefined;
    onended: (() => void) | undefined;
    connect(target: { gain: FakeParam }) { this.output = target.gain; }
    disconnect() { this.disconnected = true; }
    start(_at: number, offset: number) { started.push({ source: this, offset }); }
    stop(at: number) {
      this.stopped = true;
      this.stopAt = at;
      this.onended?.();
    }
  }

  class FakeAudioContext extends EventTarget {
    state = "running";
    get currentTime() { return currentTime; }
    destination = {};
    async resume() { this.state = "running"; }
    async decodeAudioData() { return { duration: 64 }; }
    createBufferSource() { return new FakeSource(); }
    createGain() {
      return { gain: new FakeParam(), connect() {}, disconnect() {} };
    }
  }

  Object.defineProperty(globalThis, "window", { configurable: true, value: { AudioContext: FakeAudioContext } });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      get hidden() { return hidden; },
      addEventListener: documentEvents.addEventListener.bind(documentEvents)
    }
  });
  globalThis.fetch = ((path: string, options: { signal: AbortSignal }) => new Promise((resolve) => {
    requests.push({ path, signal: options.signal, complete: (ok = true) => resolve({
      ok,
      arrayBuffer: async () => new ArrayBuffer(8)
    } as Response) });
  })) as typeof fetch;
  const settle = () => new Promise<void>((resolve) => setImmediate(resolve));

  try {
    setAudioPreferences({ music: 0, effects: 0.5 });
    await unlockAudio();
    assert.equal(requests.length, 0);

    setAudioPreferences({ music: 0.4, effects: 0.5 });
    assert.match(requests[0].path, /herd-theme\.mp3$/);
    requests[0].complete();
    await settle();
    assert.equal(started.length, 1);
    assert.equal(started[0].source.loop, true);
    assert.deepEqual(started[0].source.output?.ramps, [{ value: 0.4, time: 10.2 }]);
    for (let index = 0; index < 100; index++) setMusicScene("menu", 12);
    assert.equal(requests.length, 1);
    assert.equal(started.length, 1);

    setMusicScene("mission", 1);
    setMusicScene("mission", 6);
    assert.equal(requests[1].signal.aborted, true);
    requests[1].complete();
    requests[2].complete();
    await settle();
    assert.equal(started.length, 2);
    assert.equal(started[0].source.stopped, true);
    assert.equal(started[0].source.disconnected, true);
    assert.deepEqual(started[0].source.output?.ramps.at(-1), { value: 0, time: 10.16 });
    assert.equal(started[0].source.stopAt, 10.17);

    setMusicScene("mission", 6, true);
    assert.match(requests[3].path, /guardian-pulse\.mp3$/);
    requests[3].complete();
    await settle();
    assert.equal(started.length, 3);

    currentTime = 13;
    setAudioPreferences({ music: 0, effects: 0.5 });
    assert.equal(started[2].source.stopped, true);
    setAudioPreferences({ music: 0.4, effects: 0.5 });
    await settle();
    assert.equal(requests.length, 4);
    assert.equal(started.length, 4);
    assert.equal(started[3].offset, 3);

    hidden = true;
    documentEvents.dispatchEvent(new Event("visibilitychange"));
    assert.equal(started[3].source.stopped, true);
    hidden = false;
    documentEvents.dispatchEvent(new Event("visibilitychange"));
    await settle();
    assert.equal(started.length, 5);
    assert.equal(requests.length, 4);

    setMusicScene("silent");
    assert.equal(started[4].source.stopped, true);
    setMusicScene("mission", 7);
    requests[4].complete(false);
    await settle();
    for (let index = 0; index < 100; index++) setMusicScene("mission", 7);
    assert.equal(requests.length, 5);
    await unlockAudio();
    assert.equal(requests.length, 6);
    requests[5].complete();
    await settle();
    assert.equal(started.length, 6);
    setMusicScene("mission", 15);
    requests[6].complete(false);
    await settle();
    for (let index = 0; index < 100; index++) setMusicScene("mission", 15);
    assert.equal(requests.length, 7);
    setMusicScene("silent");
    setMusicScene("mission", 15);
    assert.equal(requests.length, 8);
    requests[7].complete();
    await settle();
    assert.equal(started.length, 7);
    setMusicScene("silent");
    assert.equal(started[6].source.stopped, true);
  } finally {
    globalThis.fetch = savedFetch;
    if (savedWindow) Object.defineProperty(globalThis, "window", savedWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (savedDocument) Object.defineProperty(globalThis, "document", savedDocument);
    else Reflect.deleteProperty(globalThis, "document");
  }
});
