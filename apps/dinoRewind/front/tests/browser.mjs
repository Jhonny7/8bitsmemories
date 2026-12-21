import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.DINO_TEST_URL || "http://127.0.0.1:5188";
const endpoint = process.env.DINO_CDP_URL || "http://127.0.0.1:9238";
const output = new URL("../artifacts/browser/", import.meta.url);
await mkdir(output, { recursive: true });
const target = await fetch(`${endpoint}/json/new?${encodeURIComponent(base)}`, { method: "PUT" }).then((response) => response.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
let sequence = 0;
const pending = new Map();
const errors = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(String(event.data));
  if (message.id) {
    const request = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) request?.reject(new Error(message.error.message));
    else request?.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails);
});
function call(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text + " " + result.exceptionDetails.exception?.description);
  return result.result.value;
}
async function wait(selector) {
  await evaluate(`new Promise((resolve,reject)=>{let tries=0;const timer=setInterval(()=>{if(document.querySelector(${JSON.stringify(selector)})){clearInterval(timer);resolve(true)}else if(++tries>100){clearInterval(timer);reject(new Error('missing selector'))}},100)})`);
}
async function screenshot(name) {
  await evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
  const image = await call("Page.captureScreenshot", { format: "png" });
  await writeFile(new URL(`${name}.png`, output), Buffer.from(image.data, "base64"));
}
try {
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await call("Page.navigate", { url: base });
  await wait(".press-start");
  await screenshot("title-desktop");
  await evaluate("document.querySelector('.press-start').click()");
  await wait(".menu-screen");
  const thumbnails = await evaluate("({worlds:document.querySelectorAll('.mini-landscape .world-backdrop image').length,continued:document.querySelectorAll('.period-art .world-backdrop image').length,placeholders:document.querySelectorAll('.mini-mountain,.mini-sun').length})");
  assert.deepEqual(thumbnails, { worlds: 4, continued: 1, placeholders: 0 });
  const scenery = await evaluate(`(async()=>{
    const {PixelArt}=await import('/src/game/pixelArt.ts');
    const {WORLDS}=await import('/src/game/catalog.ts');
    const {backdropTiles,WORLD_BACKDROP_WIDTH,WORLD_BACKDROP_HEIGHT}=await import('/src/game/backdropCatalog.ts');
    const atlas=new Image();atlas.src='/art/world-backgrounds.png';await atlas.decode();
    if(atlas.naturalWidth!==WORLD_BACKDROP_WIDTH||atlas.naturalHeight!==WORLD_BACKDROP_HEIGHT)throw new Error('atlas dimensions changed');
    const canvas=document.createElement('canvas');canvas.width=480;canvas.height=270;
    const painter=new PixelArt(canvas);painter.setBackground(atlas);
    const context=canvas.getContext('2d');
    let seams=0;
    for(const world of WORLDS){
      for(const camera of [1000,6000,12000]){
        painter.backdrop(world,camera);
        const edge=backdropTiles(camera)[1].x;
        const pixels=context.getImageData(edge-1,0,2,270).data;
        for(let y=0;y<270;y++)for(let channel=0;channel<4;channel++){
          if(pixels[y*8+channel]!==pixels[y*8+4+channel])throw new Error('background seam: '+world.key+'/'+camera+'/'+y);
        }
        seams++;
      }
    }
    return {worlds:WORLDS.length,seams};
  })()`);
  assert.deepEqual(scenery, { worlds: 16, seams: 48 });
  await screenshot("menu-desktop");
  await evaluate("document.querySelector('.continue-card .button').click()");
  await wait(".game-hud");
  await screenshot("mission-001");
  await call("Input.dispatchKeyEvent", { type: "keyDown", code: "ArrowRight", key: "ArrowRight" });
  await evaluate("new Promise(resolve=>setTimeout(resolve,600))");
  await call("Input.dispatchKeyEvent", { type: "keyUp", code: "ArrowRight", key: "ArrowRight" });
  await evaluate("document.querySelector('.hud-pause').click()");
  await wait(".pause-view");
  const firstTimer = await evaluate("document.querySelector('.hud-timer strong').textContent");
  await evaluate("new Promise(resolve=>setTimeout(resolve,1100))");
  const pausedTimer = await evaluate("document.querySelector('.hud-timer strong').textContent");
  if (firstTimer !== pausedTimer) throw new Error("pause advanced the timer");
  await screenshot("pause");
  await evaluate("document.querySelector('.pause-view .text-button').click()");
  await wait(".menu-screen");
  await call("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
  await screenshot("menu-landscape");
  await evaluate("document.querySelector('.continue-card .button').click()");
  await wait(".game-hud");
  await screenshot("game-landscape");
  const checks = await evaluate("({canvas:document.querySelectorAll('canvas').length,horizontalOverflow:document.documentElement.scrollWidth>innerWidth,controls:document.querySelectorAll('.touch-button').length,body:document.body.innerText})");
  if (checks.canvas !== 1) throw new Error("expected one Phaser canvas");
  if (checks.horizontalOverflow) throw new Error("horizontal overflow");
  if (errors.length) throw new Error(JSON.stringify(errors));
  await writeFile(new URL("results.json", output), JSON.stringify({ passed: true, checks, thumbnails, scenery, pausedTimer, errors }, null, 2));
  console.log(JSON.stringify({ passed: true, canvas: checks.canvas, controls: checks.controls, thumbnails, scenery, errors: errors.length }));
} finally {
  socket.close();
}
