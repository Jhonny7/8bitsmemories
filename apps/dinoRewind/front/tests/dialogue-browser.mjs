import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.DINO_TEST_URL || "http://127.0.0.1:5188";
const endpoint = process.env.DINO_CDP_URL || "http://127.0.0.1:9238";
const output = new URL("../artifacts/dialogue/", import.meta.url);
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
  await call("Page.addScriptToEvaluateOnNewDocument", {source: "localStorage.setItem('dino-rewind.intro-video-hidden.v1','true')"});
  await call("Emulation.setDeviceMetricsOverride", {width: 960, height: 540, deviceScaleFactor: 1, mobile: false});
  await call("Page.navigate", {url: base});
  await wait(".press-start");
  await evaluate("document.querySelector('.press-start').click()");
  await wait(".story-dialogue-row");
  await screenshot("prologue-landscape");
  const layout = await evaluate(`(() => {
    const scene=document.querySelector('.story-stage').getBoundingClientRect();
    const box=document.querySelector('.story-dialogue-row').getBoundingClientRect();
    return {full:scene.width>=950&&scene.height>=530,bottom:box.top>250,characters:document.querySelectorAll('.story-stage-chrono,.story-stage-speaker').length};
  })()`);
  assert.deepEqual(layout,{full:true,bottom:true,characters:2});
  await evaluate("document.querySelector('.story-actions .button').click()");
  await screenshot("family-dialogue");
  await call("Emulation.setDeviceMetricsOverride", {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
  await screenshot("prologue-portrait");
  assert.equal(await evaluate("document.documentElement.scrollWidth<=innerWidth"),true);
  await evaluate("document.querySelector('.story-skip-button').click()");
  await wait(".menu-screen");
  await call("Emulation.setDeviceMetricsOverride", {width: 960, height: 540, deviceScaleFactor: 1, mobile: false});
  const gate=await evaluate(`(async()=>{
    const {createGameRuntime}=await import('/src/game/runtime.ts');
    const {MISSIONS}=await import('/src/game/catalog.ts');
    const m=structuredClone(MISSIONS.find(m=>m.boss));
    m.boss.arenaStart=m.playerStart.x+20;m.boss.arenaEnd=m.playerStart.x+400;m.boss.x=m.playerStart.x+180;
    const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:99999';document.body.append(host);
    let encounters=0;let times=[];
    const runtime=createGameRuntime(host,{reducedMotion:true,onBootComplete(){runtime.start(m,'classic')},onSnapshot(s){times.push(s.remaining)},onResult(){},onBossEncounter(){encounters++}});
    await new Promise(r=>setTimeout(r,5000));
    if(!times.length)throw new Error("missing snapshots");const before=times.at(-1);await new Promise(r=>setTimeout(r,250));const after=times.at(-1);
    runtime.destroy();host.remove();return{encounters,paused:before===after};
  })()`);
  assert.deepEqual(gate,{encounters:1,paused:true});
  assert.equal(errors.length,0);
  await writeFile(new URL('results.json',output),JSON.stringify({layout,gate,errors},null,2));
  console.log(JSON.stringify({layout,gate,errors}));
} finally {
  socket.close();
}
