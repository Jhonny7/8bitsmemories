import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.DINO_TEST_URL || "http://127.0.0.1:5188";
const endpoint = process.env.DINO_CDP_URL || "http://127.0.0.1:9238";
const output = new URL("../artifacts/environment/", import.meta.url);
await mkdir(output, { recursive: true });
const target = await fetch(`${endpoint}/json/new?${encodeURIComponent(base)}`, { method: "PUT" }).then((response) => response.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
const pending = new Map();
const errors = [];
let sequence = 0;
socket.addEventListener("message", (event) => {
  const message = JSON.parse(String(event.data));
  if (message.id) {
    const entry = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) entry?.reject(new Error(message.error.message));
    else entry?.resolve(message.result);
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
async function wait(expression) {
  await evaluate(`new Promise((resolve,reject)=>{let tries=0;const timer=setInterval(()=>{if(${expression}){clearInterval(timer);resolve(true)}else if(++tries>100){clearInterval(timer);reject(new Error('timeout'))}},100)})`);
}
async function click(label, scope = "document") {
  await evaluate(`(()=>{const el=[...${scope}.querySelectorAll('button')].find(item=>item.textContent.trim().endsWith(${JSON.stringify(label)}));if(!el)throw new Error('missing button: '+${JSON.stringify(label)});el.click()})()`);
}
async function screenshot(name) {
  const image = await call("Page.captureScreenshot", { format: "png" });
  await writeFile(new URL(`${name}.png`, output), Buffer.from(image.data, "base64"));
}
async function chooseWorld(id) {
  await evaluate(`(()=>{const select=document.querySelector('#maker-mission');const setter=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set;setter.call(select,'${id}');select.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await wait(`document.querySelector('#maker-mission')?.value==='${id}'`);
  await evaluate("new Promise(resolve=>setTimeout(resolve,250))");
}
async function place(x, y) {
  const point = await evaluate(`(()=>{const p=new DOMPoint(${x},${y}).matrixTransform(document.querySelector('.maker-stage').getScreenCTM());return {x:p.x,y:p.y}})()`);
  for (const type of ["mousePressed", "mouseReleased"]) await call("Input.dispatchMouseEvent", { type, ...point, button: "left", buttons: type === "mousePressed" ? 1 : 0, clickCount: 1 });
}

try {
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Page.addScriptToEvaluateOnNewDocument", { source: `
    localStorage.setItem('dino-rewind.profile.v1',JSON.stringify({version:1,progress:{},account:null,preferences:{language:'en'}}));
    localStorage.setItem('dino-rewind.intro-video-hidden.v1','true');
    localStorage.setItem('dino-rewind.hidden-stories.v1',JSON.stringify(['global',...Array.from({length:16},(_,i)=>'world-'+(i+1))]));
    localStorage.removeItem('dino-rewind.maker-drafts.v1');
  ` });
  await call("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  await call("Page.navigate", { url: base });
  await wait("document.querySelector('.press-start')");
  await evaluate("document.querySelector('.press-start').click()");
  await wait("document.querySelector('.menu-screen')");
  await click("Maker mode", "document.querySelector('.side-nav')");
  await wait("document.querySelector('.maker-stage')");
  await chooseWorld(1);
  assert.equal(await evaluate("[...document.querySelectorAll('.maker-palette-tabs button')].some(b=>b.textContent.trim().endsWith('Vine'))"), false);
  await click("Platforms", "document.querySelector('.maker-palette-tabs')");
  assert.equal(await evaluate("[...document.querySelectorAll('.maker-asset')].some(b=>b.textContent.includes('Temporary cloud'))"), false);
  await chooseWorld(9);
  assert.equal(await evaluate("[...document.querySelectorAll('.maker-palette-tabs button')].some(b=>b.textContent.trim().endsWith('Vine'))"), true);
  await click("Gap", "document.querySelector('.maker-palette-tabs')");
  await place(240, 245);
  await wait("document.querySelector('.maker-inspector-heading h3')?.textContent==='Gap'");
  await click("Vine", "document.querySelector('.maker-palette-tabs')");
  await place(390, 48);
  await wait("document.querySelector('.maker-inspector-heading h3')?.textContent==='Vine'");
  await click("Collectible", "document.querySelector('.maker-palette-tabs')");
  await click("Shield", "document.querySelector('.maker-asset-grid')");
  await place(350, 180);
  await click("Platforms", "document.querySelector('.maker-palette-tabs')");
  await click("Temporary cloud", "document.querySelector('.maker-asset-grid')");
  await place(180, 130);
  await evaluate("document.querySelector('.maker-actions button').click()");
  const saved = await evaluate("JSON.parse(localStorage.getItem('dino-rewind.maker-drafts.v1')).find(d=>d.missionId===9).mission");
  assert.ok(saved.gaps.some(gap => gap.x === 240));
  assert.ok(saved.vines.some(vine => vine.x === 384));
  assert.ok(saved.collectibles.some(item => item.kind === "shield"));
  assert.ok(saved.platforms.some(platform => platform.kind === "cloud" && platform.x === 192));
  assert.equal(await evaluate("document.querySelectorAll('.maker-stage image[href$=\"environment-atlas.png\"]').length>0"), true);
  await screenshot("maker-new-items");
  await call("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");
  assert.equal(await evaluate("document.querySelector('.game-drawer').scrollWidth<=document.querySelector('.game-drawer').clientWidth+1"), true);
  const thumbnailGeometry = await evaluate("[...document.querySelectorAll('.maker-asset > svg svg')].map(svg=>getComputedStyle(svg).height)");
  assert.ok(thumbnailGeometry.length > 0 && thumbnailGeometry.every(height => height !== "65px"));
  await screenshot("maker-mobile");
  await call("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
  await click("Test mission", "document.querySelector('.maker-actions')");
  await wait("document.querySelector('.game-hud')");
  await screenshot("game-new-items");
  const rendered = await evaluate(`(async()=>{
    const {PixelArt}=await import('/src/game/pixelArt.ts');
    const {Simulation}=await import('/src/game/simulation.ts');
    const {MISSIONS,WORLDS}=await import('/src/game/catalog.ts');
    const {vibrateOnDamage}=await import('/src/services/haptics.ts');
    const load=async(src)=>{const image=new Image();image.src=src;await image.decode();return image};
    const [background,hero,atlas]=await Promise.all(['art/world-backgrounds.png','art/dino-frames.png','art/environment-atlas.png'].map(src=>load('/'+src)));
    const canvas=document.createElement('canvas');canvas.width=480;canvas.height=270;
    canvas.style='position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;object-fit:contain;background:#102c35;image-rendering:pixelated';document.body.append(canvas);
    const painter=new PixelArt(canvas);painter.setBackground(background);painter.setSprites(hero,null);painter.setEnvironment(atlas);
    const mission=structuredClone(MISSIONS[8]);mission.playerStart={x:128,y:180};mission.vines=[{id:'v1',x:140,y:20,length:180,amplitude:32,period:4,phase:0}];mission.enemies=[];mission.hazards=[];mission.weather='clear';mission.gaps=[{id:'hole',x:240,w:96}];
    const sim=new Simulation(mission);sim.command({type:'attack',active:true});sim.advance(1/60);sim.command({type:'attack',active:false});
    for(let i=0;i<30;i++)sim.advance(1/60);
    painter.draw(mission,WORLDS[8],sim.snapshot(),false);
    const initial=canvas.toDataURL();sim.advance(0.1);painter.draw(mission,WORLDS[8],sim.snapshot(),false);
    let vibrated=0;Object.defineProperty(navigator,'vibrate',{configurable:true,value:()=>{vibrated++;return true}});await vibrateOnDamage();
    return {animated:canvas.toDataURL()!==initial,attached:sim.snapshot().attachedVine,vibrated};
  })()`);
  assert.deepEqual(rendered, { animated: true, attached: "v1", vibrated: 1 });
  await screenshot("vine-grip-render");
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ passed: true, maker: ["epoch filters", "gap", "vine", "shield", "cloud", "save", "test"], render: rendered, screenshots: output.pathname }));
} catch (error) {
  await screenshot("failure");
  console.error(await evaluate("document.body.innerText.slice(-1800)"));
  throw error;
} finally {
  await call("Page.close");
  socket.close();
}
