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
  await writeFile(new URL("results.json", output), JSON.stringify({ passed: true, checks, pausedTimer, errors }, null, 2));
  console.log(JSON.stringify({ passed: true, canvas: checks.canvas, controls: checks.controls, errors: errors.length }));
} finally {
  socket.close();
}
