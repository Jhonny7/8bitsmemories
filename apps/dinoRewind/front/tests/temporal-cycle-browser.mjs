import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.DINO_TEST_URL || "http://127.0.0.1:5188";
const endpoint = process.env.DINO_CDP_URL || "http://127.0.0.1:9338";
const output = new URL("../artifacts/encounters/", import.meta.url);
await mkdir(output, { recursive: true });
const target = await fetch(`${endpoint}/json/new?${encodeURIComponent(base)}`, { method: "PUT" }).then((response) => response.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
let sequence = 0;
const pending = new Map();
const errors = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(String(event.data));
  if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails);
  const request = pending.get(message.id);
  if (!request) return;
  pending.delete(message.id);
  if (message.error) request.reject(new Error(message.error.message));
  else request.resolve(message.result);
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
async function wait(selector) {
  await evaluate(`new Promise((resolve,reject)=>{let count=0;const timer=setInterval(()=>{if(document.querySelector(${JSON.stringify(selector)})){clearInterval(timer);resolve(true)}else if(count++>180){clearInterval(timer);reject(new Error('missing '+${JSON.stringify(selector)}))}},100)})`);
}
async function capture(name) {
  const result = await call("Page.captureScreenshot", { format: "png" });
  await writeFile(new URL(`${name}.png`, output), Buffer.from(result.data, "base64"));
}
try {
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
  const seed = await call("Page.addScriptToEvaluateOnNewDocument", { source: `
    localStorage.setItem('dino-rewind.intro-video-hidden.v1','true');
    localStorage.setItem('dino-rewind.hidden-stories.v1',JSON.stringify(['global',...Array.from({length:16},(_,i)=>'boss-'+(i+1))]));
    localStorage.setItem('dino-rewind.profile.v1',JSON.stringify({version:1,account:null,preferences:{language:'es',music:0,effects:0},temporalCycle:{remaining:6,cycle:1},progress:{'102':{classic:{stars:3,bestRemainingMs:120000,fossils:['f1','f2','f3'],core:true}}}}));
  ` });
  await call("Page.navigate", { url: base });
  await call("Page.bringToFront");
  await wait(".press-start");
  await call("Page.removeScriptToEvaluateOnNewDocument", { identifier: seed.identifier });
  await evaluate("document.querySelector('.press-start').click()");
  await wait(".temporal-cycle-panel");
  assert.equal(await evaluate("JSON.parse(localStorage.getItem('dino-rewind.profile.v1')).temporalCycle.remaining"), 6);
  await evaluate("document.querySelector('.continue-card .button').click()");
  await wait(".game-cycle-clock");
  assert.equal(await evaluate("document.querySelectorAll('.touch-button').length"), 4);
  await call("Input.dispatchKeyEvent", { type: "keyDown", code: "KeyR", key: "r" });
  await evaluate("new Promise(resolve=>setTimeout(resolve,150))");
  await call("Input.dispatchKeyEvent", { type: "keyUp", code: "KeyR", key: "r" });
  assert.equal(await evaluate("document.querySelector('.roar-status').classList.contains('ready')"), false);
  await capture("global-clock-and-roar-mobile");
  await evaluate("document.querySelector('.hud-pause').click()");
  await wait(".pause-view");
  const paused = await evaluate("JSON.parse(localStorage.getItem('dino-rewind.profile.v1')).temporalCycle.remaining");
  await evaluate("new Promise(resolve=>setTimeout(resolve,1100))");
  assert.equal(await evaluate("JSON.parse(localStorage.getItem('dino-rewind.profile.v1')).temporalCycle.remaining"), paused);
  await evaluate("document.querySelector('.pause-view .button-primary').click()");
  await wait(".result-view");
  const exhausted = await evaluate("JSON.parse(localStorage.getItem('dino-rewind.profile.v1'))");
  assert.equal(exhausted.temporalCycle.remaining, 0);
  assert.ok(await evaluate("document.querySelector('.result-view').textContent.includes('anomalía')"));
  await capture("anomaly-expired");
  await evaluate("document.querySelector('.result-view .button-primary').click()");
  await wait(".temporal-cycle-panel");
  const rewound = await evaluate("JSON.parse(localStorage.getItem('dino-rewind.profile.v1'))");
  assert.deepEqual(rewound.temporalCycle, { remaining: 4320, cycle: 2 });
  assert.deepEqual(rewound.progress, exhausted.progress);
  await call("Page.reload");
  await wait(".press-start");
  assert.deepEqual(await evaluate("JSON.parse(localStorage.getItem('dino-rewind.profile.v1')).temporalCycle"), rewound.temporalCycle);
  await evaluate(`(async()=>{
    const {PixelArt}=await import('/src/game/pixelArt.ts');
    const {Simulation}=await import('/src/game/simulation.ts');
    const {MISSIONS,WORLDS}=await import('/src/game/catalog.ts');
    const image=async(path)=>{const item=new Image();item.src=path;await item.decode();return item};
    const canvas=document.createElement('canvas');
    canvas.width=480;canvas.height=270;
    canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#102f43;z-index:999999';
    document.body.append(canvas);
    const painter=new PixelArt(canvas);
    painter.setBackground(await image('/art/world-backgrounds.png'));
    painter.setEnvironment(await image('/art/environment-atlas.png'));
    window.encounterReview={canvas,painter,Simulation,MISSIONS,WORLDS,image};
  })()`);
  const guardians = [];
  for (let index = 0; index < 16; index++) {
    const guardian = await evaluate(`(async()=>{
      const {painter,Simulation,MISSIONS,WORLDS,image}=window.encounterReview;
      const mission=structuredClone(MISSIONS[${index}]);
      const species=mission.boss.kind==='orthocone'?'orthoceratida':mission.boss.kind;
      const sheets=new Map([[species,await image('/assets/enemies/'+mission.worldKey+'/'+species+'.png')]]);
      painter.setSprites(await image('/art/dino-frames.png'),await image('/art/creature-atlas.png'),sheets);
      mission.enemies=[];mission.hazards=[];mission.chase=null;
      const environment=mission.boss.roar.environment;
      mission.playerStart={x:mission.boss.arenaStart,y:environment==='aquatic'?mission.boss.y:mission.groundY-12};
      const simulation=new Simulation(mission,'classic',3600);
      simulation.player.invulnerable=1000;
      for(let frame=0;frame<900&&simulation.boss.phase!=='recover';frame++)simulation.advance(1/60);
      simulation.player.x=simulation.boss.x-54;
      simulation.player.y=environment==='aquatic'?simulation.boss.y:mission.groundY-12;
      if(environment==='canopy'){
        const perch=mission.platforms.filter(p=>p.id.startsWith('guardian-echo-perch')).sort((a,b)=>Math.abs(a.x+a.w/2-simulation.boss.x)-Math.abs(b.x+b.w/2-simulation.boss.x))[0];
        simulation.player.x=perch.x+perch.w/2;simulation.player.y=perch.y-12;
      }
      simulation.player.vx=0;simulation.player.vy=0;
      simulation.player.facing=simulation.boss.x<simulation.player.x?-1:1;
      simulation.command({type:'roar',active:true});simulation.advance(1/60);
      const snapshot=simulation.snapshot();
      snapshot.player.invulnerable=0;
      snapshot.cameraX=Math.max(0,Math.min(mission.width-480,(snapshot.player.x+snapshot.boss.x)/2-240));
      painter.draw(mission,WORLDS[mission.world-1],snapshot,false);
      return {id:mission.id,species,environment,health:snapshot.boss.health,maxHealth:snapshot.boss.maxHealth,roar:snapshot.roar,spriteWidth:sheets.get(species).width};
    })()`);
    assert.ok(guardian.health < guardian.maxHealth, `${guardian.id}: roar did not damage the guardian in its arena`);
    assert.ok(guardian.roar > 0);
    assert.equal(guardian.spriteWidth, 1280);
    guardians.push(guardian);
    if ([1, 6, 7, 15].includes(guardian.id)) await capture(`guardian-${guardian.environment}`);
  }
  assert.equal(errors.length, 0, JSON.stringify(errors));
  await writeFile(new URL("cycle-results.json", output), JSON.stringify({ passed: true, paused, exhausted: exhausted.temporalCycle, rewound: rewound.temporalCycle, recordsPreserved: true, guardians, errors }, null, 2) + "\n");
  console.log(JSON.stringify({ passed: true, recordsPreserved: true, paused, cycle: rewound.temporalCycle.cycle, guardians: guardians.length }));
} finally {
  socket.close();
  await fetch(`${endpoint}/json/close/${target.id}`).catch(() => undefined);
}
