import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.DINO_TEST_URL || "http://127.0.0.1:5188";
const endpoint = process.env.DINO_CDP_URL || "http://127.0.0.1:9338";
const output = new URL("../artifacts/campaign/", import.meta.url);
await mkdir(output, { recursive: true });
const target = await fetch(`${endpoint}/json/new?${encodeURIComponent(base)}`, { method: "PUT" }).then((response) => response.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
const pending = new Map();
let sequence = 0;
socket.addEventListener("message", (event) => {
  const message = JSON.parse(String(event.data));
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
try {
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await call("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage.setItem('dino-rewind.intro-video-hidden.v1','true');` });
  await call("Page.navigate", { url: base });
  await evaluate(`new Promise((resolve,reject)=>{let count=0;const timer=setInterval(()=>{if(document.querySelector('.press-start')){clearInterval(timer);resolve(true)}else if(count++>100){clearInterval(timer);reject(new Error('title did not load'))}},100)})`);
  const tracks = await evaluate(`(async()=>{
    const {default:manifest}=await import('/src/services/music-manifest.json');
    const context=new AudioContext();
    const paths=[...new Set([manifest.menu,manifest.boss,...Object.values(manifest.worlds)])];
    const result=[];
    for(const path of paths){
      const response=await fetch('/'+path);
      if(!response.ok)throw new Error(path+' missing');
      const buffer=await context.decodeAudioData(await response.arrayBuffer());
      let peak=0;let energy=0;
      const values=buffer.getChannelData(0);
      for(let i=0;i<values.length;i++){peak=Math.max(peak,Math.abs(values[i]));energy+=values[i]*values[i]}
      result.push({path,duration:buffer.duration,peak,rms:Math.sqrt(energy/values.length)});
    }
    await context.close();
    return result;
  })()`);
  assert.equal(tracks.length, 7);
  for (const track of tracks) {
    assert.ok(track.duration > 25 && track.duration < 70);
    assert.ok(track.peak > 0.1 && track.peak < 0.99);
    assert.ok(track.rms > 0.01);
  }
  await evaluate(`(async()=>{
    const {PixelArt}=await import('/src/game/pixelArt.ts');
    const {Simulation}=await import('/src/game/simulation.ts');
    const {MISSIONS,WORLDS}=await import('/src/game/catalog.ts');
    const image=async(path)=>{const item=new Image();item.src=path;await item.decode();return item};
    const canvas=document.createElement('canvas');canvas.width=480;canvas.height=270;canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#102f43;z-index:999999';
    document.body.append(canvas);
    const painter=new PixelArt(canvas);
    painter.setBackground(await image('/art/world-backgrounds.png'));
    painter.setEnvironment(await image('/art/environment-atlas.png'));
    window.campaignReview={canvas,painter,Simulation,MISSIONS,WORLDS,image};
  })()`);
  const samples = [];
  for (const [id, label] of [[1, "aquatic"], [6, "vines"], [12, "extinction"], [15, "ice"]]) {
    const sample = await evaluate(`(async()=>{
      const {painter,Simulation,MISSIONS,WORLDS,image}=window.campaignReview;
      const mission=MISSIONS[${id - 1}];
      const sheets=new Map();
      for(const species of new Set(mission.enemies.map(e=>e.species)))sheets.set(species,await image('/assets/enemies/'+mission.worldKey+'/'+species+'.png'));
      painter.setSprites(await image('/art/dino-frames.png'),await image('/art/creature-atlas.png'),sheets);
      const simulation=new Simulation(mission);
      simulation.player.x=mission.vines?.[0]?.x-150||360;
      simulation.player.y=mission.world<=5?155:180;
      simulation.elapsed=2;simulation.environmentTime=2;
      const start=performance.now();
      for(let frame=0;frame<60;frame++)painter.draw(mission,WORLDS[mission.world-1],simulation.snapshot(),false);
      return {id:mission.id,enemies:mission.enemies.length,platforms:mission.platforms.length,averageFrameMs:(performance.now()-start)/60};
    })()`);
    samples.push(sample);
    const capture = await call("Page.captureScreenshot", { format: "png" });
    await writeFile(new URL(`${label}.png`, output), Buffer.from(capture.data, "base64"));
    assert.ok(sample.averageFrameMs < 50, `${id}: rendering takes too long`);
  }
  await writeFile(new URL("results.json", output), JSON.stringify({ passed: true, tracks, samples }, null, 2) + "\n");
  console.log(JSON.stringify({ passed: true, tracks: tracks.length, samples }));
} finally {
  socket.close();
  await fetch(`${endpoint}/json/close/${target.id}`).catch(() => undefined);
}
