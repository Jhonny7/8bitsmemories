import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const base = process.env.DINO_TEST_URL || "http://127.0.0.1:5188";
const endpoint = process.env.DINO_CDP_URL || "http://127.0.0.1:9238";
const output = new URL("../artifacts/browser-maker/", import.meta.url);
const locale = JSON.parse(await readFile(new URL("../src/i18n/en.json", import.meta.url), "utf8"));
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
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function waitFor(expression) {
  await evaluate(`new Promise((resolve,reject)=>{let tries=0;const timer=setInterval(()=>{if(${expression}){clearInterval(timer);resolve(true)}else if(++tries>150){clearInterval(timer);reject(new Error('condition timeout: '+${JSON.stringify(expression)}))}},100)})`);
}
async function clickLabel(label, scope = "document") {
  await evaluate(`(()=>{const button=[...${scope}.querySelectorAll('button')].find(item=>item.textContent.trim().endsWith(${JSON.stringify(label)}));if(!button)throw new Error('button missing: '+${JSON.stringify(label)});button.click()})()`);
}
async function screenshot(name) {
  await evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
  const captured = await call("Page.captureScreenshot", { format: "png" });
  await writeFile(new URL(`${name}.png`, output), Buffer.from(captured.data, "base64"));
}
async function stagePointer(type, x, y) {
  const point = await evaluate(`(()=>{const stage=document.querySelector('.maker-stage');const point=new DOMPoint(${x},${y}).matrixTransform(stage.getScreenCTM());return {x:point.x,y:point.y}})()`);
  await call("Input.dispatchMouseEvent", { type, ...point, button: type === "mouseMoved" ? "none" : "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
}
async function place(x, y) {
  await stagePointer("mousePressed", x, y);
  await stagePointer("mouseReleased", x, y);
}
const countObjects = () => evaluate("document.querySelector('.maker-stage').querySelectorAll(':scope > g.maker-object').length");
const savedMission = () => evaluate("JSON.parse(localStorage.getItem('dino-rewind.maker-drafts.v1')).find(item=>item.missionId===1).mission");

try {
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Page.addScriptToEvaluateOnNewDocument", { source: `
    localStorage.setItem('dino-rewind.profile.v1', JSON.stringify({
      version: 1, progress: {}, account: null, preferences: { language: 'en' }
    }));
    localStorage.removeItem('dino-rewind.maker-drafts.v1');
  ` });
  await call("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await call("Page.navigate", { url: base });
  await waitFor("document.querySelector('.press-start')");
  await evaluate("document.querySelector('.press-start').click()");
  await waitFor("document.querySelector('.menu-screen')");
  await clickLabel(locale.maker.title, "document.querySelector('.side-nav')");
  await waitFor("document.querySelector('.maker-stage')");
  await screenshot("maker-desktop");
  const initialCount = await countObjects();
  await clickLabel(locale.maker.tool.platform, "document.querySelector('.maker-palette-tabs')");
  await clickLabel(locale.maker.platformKinds.oneWay, "document.querySelector('.maker-asset-grid')");
  await place(192, 120);
  assert.equal(await countObjects(), initialCount + 1);
  await clickLabel(locale.maker.undo, "document.querySelector('.maker-history')");
  assert.equal(await countObjects(), initialCount);
  await clickLabel(locale.maker.redo, "document.querySelector('.maker-history')");
  assert.equal(await countObjects(), initialCount + 1);
  await clickLabel(locale.maker.tool.select, "document.querySelector('.maker-palette-tabs')");
  await place(216, 126);
  const handle = await evaluate("(()=>{const r=document.querySelector('.maker-resize').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await call("Input.dispatchMouseEvent", { type: "mousePressed", ...handle, button: "left", buttons: 1, clickCount: 1 });
  const dragScale = await evaluate("document.querySelector('.maker-stage').getBoundingClientRect().width/480");
  await call("Input.dispatchMouseEvent", { type: "mouseMoved", x: handle.x + 48 * dragScale, y: handle.y, button: "none", buttons: 1 });
  await call("Input.dispatchMouseEvent", { type: "mouseReleased", x: handle.x + 48 * dragScale, y: handle.y, button: "left", buttons: 0, clickCount: 1 });
  await evaluate("document.querySelector('.maker-actions .button-primary').click()");
  const platformDraft = await savedMission();
  assert.equal(platformDraft.platforms.at(-1).w, 144);
  await clickLabel(locale.maker.tool.enemy, "document.querySelector('.maker-palette-tabs')");
  assert.equal(await evaluate("document.querySelectorAll('.maker-asset-grid .maker-asset').length"), 10);
  await place(312, 156);
  await clickLabel(locale.maker.tool.decoration, "document.querySelector('.maker-palette-tabs')");
  assert.equal(await evaluate("document.querySelectorAll('.maker-asset-grid .maker-asset').length"), 2);
  await evaluate("window.restoreMakerStorage=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='dino-rewind.maker-drafts.v1')throw new DOMException('Storage full','QuotaExceededError');return window.restoreMakerStorage.call(this,key,value)}");
  await place(144, 240);
  await waitFor("document.querySelector('.maker-workspace [role=alert]')");
  await evaluate("Storage.prototype.setItem=window.restoreMakerStorage;delete window.restoreMakerStorage");
  await evaluate("document.querySelector('.maker-actions .button-primary').click()");
  await waitFor("!document.querySelector('.maker-workspace [role=alert]')");
  const draft = await savedMission();
  assert.equal(draft.enemies.length, platformDraft.enemies.length + 1);
  assert.equal(draft.decorations.length, platformDraft.decorations.length + 1);
  await screenshot("maker-placed");
  await clickLabel(locale.maker.test, "document.querySelector('.maker-actions')");
  await waitFor("document.querySelector('.game-hud') && document.querySelector('.oxygen-meter')");
  await screenshot("aquatic-mission-desktop");
  const oxygen = await evaluate("Number(document.querySelector('.oxygen-meter').getAttribute('aria-valuenow'))");
  assert.ok(oxygen <= 12 && oxygen > 0);
  await call("Input.dispatchKeyEvent", { type: "keyDown", code: "Space", key: " " });
  await evaluate("new Promise(resolve=>setTimeout(resolve,120))");
  await call("Input.dispatchKeyEvent", { type: "keyUp", code: "Space", key: " " });
  await screenshot("aquatic-stroke");
  await clickLabel(locale.maker.return, "document.querySelector('.maker-test-tools')");
  await waitFor("document.querySelector('.maker-stage')");
  assert.equal(await countObjects(), initialCount + 3);
  assert.equal(await evaluate("Object.keys(JSON.parse(localStorage.getItem('dino-rewind.profile.v1')).progress).length"), 0);
  await call("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
  await screenshot("maker-landscape");
  const overflow = await evaluate("document.documentElement.scrollWidth>innerWidth");
  assert.equal(overflow, false);
  assert.equal(errors.length, 0, JSON.stringify(errors));
  const checks = { passed: true, initialCount, savedPlatformWidth: platformDraft.platforms.at(-1).w, speciesPalette: 10, earlyPeriodPlants: 2, aquaticOxygen: oxygen, autosaveErrorHandled: true, editsRetainedAfterTest: true, campaignProgressUnchanged: true, horizontalOverflow: overflow, runtimeErrors: errors.length };
  await writeFile(new URL("results.json", output), JSON.stringify(checks, null, 2));
  console.log(JSON.stringify(checks));
} catch (error) {
  await screenshot("failure").catch(() => undefined);
  await writeFile(new URL("failure.json", output), JSON.stringify({ error: String(error), errors }, null, 2));
  throw error;
} finally {
  socket.close();
}
