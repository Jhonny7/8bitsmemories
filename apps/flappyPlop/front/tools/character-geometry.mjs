import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("@capacitor/assets"))("sharp");
const root = new URL("../", import.meta.url);
const specifications = { birds: 10, poses: 10, npcs: 4, pedestrians: 8, "feeding-women": 10 };

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function componentsOf(data, width, height) {
  const labels = new Int32Array(width * height);
  const queue = new Int32Array(width * height);
  const components = [];
  let next = 0;
  for (let pixel = 0; pixel < labels.length; pixel++) {
    if (labels[pixel] || data[pixel * 4 + 3] < 100) continue;
    const id = ++next;
    let head = 0;
    let tail = 1;
    let left = width;
    let top = height;
    let right = 0;
    let bottom = 0;
    queue[0] = pixel;
    labels[pixel] = id;
    while (head < tail) {
      const current = queue[head++];
      const x = current % width;
      const y = Math.floor(current / width);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const neighbor = ny * width + nx;
          if (labels[neighbor] || data[neighbor * 4 + 3] < 100) continue;
          labels[neighbor] = id;
          queue[tail++] = neighbor;
        }
      }
    }
    components.push({ id, area: tail, x: left, y: top, w: right - left + 1, h: bottom - top + 1 });
  }
  return { labels, components };
}

function eyeAnchor(body, data, labels, width) {
  const visited = new Set();
  const candidates = [];
  const left = Math.floor(body.x + body.w * 0.6);
  const bottom = Math.floor(body.y + body.h * 0.82);
  const white = (x, y) => {
    const pixel = y * width + x;
    const offset = pixel * 4;
    return labels[pixel] === body.id && data[offset] > 215 && data[offset + 1] > 215 && data[offset + 2] > 200;
  };
  for (let y = body.y; y <= bottom; y++) {
    for (let x = left; x < body.x + body.w; x++) {
      const pixel = y * width + x;
      if (visited.has(pixel) || !white(x, y)) continue;
      const queue = [[x, y]];
      visited.add(pixel);
      let index = 0;
      let sumX = 0;
      let sumY = 0;
      while (index < queue.length) {
        const [cx, cy] = queue[index++];
        sumX += cx;
        sumY += cy;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx;
          const ny = cy + dy;
          const neighbor = ny * width + nx;
          if (nx < left || nx >= body.x + body.w || ny < body.y || ny > bottom || visited.has(neighbor) || !white(nx, ny)) continue;
          visited.add(neighbor);
          queue.push([nx, ny]);
        }
      }
      if (queue.length < 20 || queue.length > 1300) continue;
      const cx = sumX / queue.length;
      const cy = sumY / queue.length;
      const distance = Math.hypot(cx - (body.x + body.w * 0.82), cy - (body.y + body.h * 0.4));
      candidates.push({ x: cx, y: cy, score: queue.length / (80 + distance * distance) });
    }
  }
  return candidates.sort((a, b) => b.score - a.score)[0];
}

function bodyMask(body, labels, width) {
  const rectangles = [];
  let previous = new Map();
  for (let y = body.y; y < body.y + body.h; y++) {
    const current = new Map();
    let x = body.x;
    while (x < body.x + body.w) {
      if (labels[y * width + x] !== body.id) { x++; continue; }
      const start = x;
      while (x < body.x + body.w && labels[y * width + x] === body.id) x++;
      const length = x - start;
      const key = `${start}:${length}`;
      const prior = previous.get(key);
      if (prior) {
        prior[3]++;
        current.set(key, prior);
      } else {
        const rectangle = [start - body.x, y - body.y, length, 1];
        rectangles.push(rectangle);
        current.set(key, rectangle);
      }
    }
    previous = current;
  }
  return rectangles;
}

const result = {};
for (const [key, rows] of Object.entries(specifications)) {
  const source = await sharp(fileURLToPath(new URL(`public/art/${key}.png`, root))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = source.info;
  const { labels, components } = componentsOf(source.data, width, height);
  const minimum = width * height / (8 * rows) * 0.12;
  const frames = {};
  const groups = Array.from({ length: rows }, () => []);
  for (const body of components) {
    if (body.area < minimum || body.w > width / 8 * 1.6 || body.h > height / rows * 1.7) continue;
    const row = Math.min(rows - 1, Math.floor((body.y + body.h / 2) / (height / rows)));
    const column = Math.min(7, Math.floor((body.x + body.w / 2) / (width / 8)));
    const existing = groups[row].find((entry) => entry.column === column);
    if (existing && existing.body.area >= body.area) continue;
    if (existing) groups[row].splice(groups[row].indexOf(existing), 1);
    groups[row].push({ body, column });
  }
  const metrics = [];
  let halfWidth = 0;
  let above = 0;
  let below = 0;
  for (let row = 0; row < rows; row++) {
    const group = groups[row];
    if (group.length < 6) throw new Error(`${key}:${row} has fewer than six complete character frames`);
    const referenceHeight = median(group.map(({ body }) => body.h));
    const referenceWidth = median(group.map(({ body }) => body.w));
    metrics.push({ referenceHeight, completeFrames: group.map((entry) => entry.column).sort((a, b) => a - b) });
    for (const { body, column } of group) {
      const eye = key === "birds" || key === "poses" ? eyeAnchor(body, source.data, labels, width) : null;
      let anchorX = body.x + body.w / 2;
      let anchorY = body.y + body.h;
      if (key === "birds" || key === "poses") {
        anchorX = eye ? eye.x - referenceWidth * 0.22 : anchorX;
        anchorY = eye ? eye.y + referenceHeight * 0.18 : body.y + body.h / 2;
      } else if (key === "feeding-women") {
        let sum = 0;
        let count = 0;
        for (let y = Math.floor(body.y + body.h * 0.82); y < body.y + body.h; y++) {
          for (let x = body.x; x < body.x + body.w; x++) {
            if (labels[y * width + x] === body.id) { sum += x; count++; }
          }
        }
        if (count) anchorX = sum / count;
      }
      anchorX = Math.round(anchorX);
      anchorY = Math.round(anchorY);
      halfWidth = Math.max(halfWidth, anchorX - body.x, body.x + body.w - anchorX);
      above = Math.max(above, anchorY - body.y);
      below = Math.max(below, body.y + body.h - anchorY);
      frames[`${row}-${column}`] = {
        x: body.x,
        y: body.y,
        w: body.w,
        h: body.h,
        anchorX: anchorX - body.x,
        anchorY: anchorY - body.y,
        mask: bodyMask(body, labels, width),
      };
    }
    for (let column = 0; column < 8; column++) {
      if (frames[`${row}-${column}`]) continue;
      const replacement = [...group].sort((a, b) => Math.abs(a.column - column) - Math.abs(b.column - column))[0];
      frames[`${row}-${column}`] = frames[`${row}-${replacement.column}`];
    }
  }
  const centered = key === "birds" || key === "poses";
  const cellWidth = Math.ceil(halfWidth) * 2 + 8;
  const cellHeight = centered ? Math.ceil(Math.max(above, below)) * 2 + 8 : Math.ceil(above + below) + 8;
  const originX = Math.floor(cellWidth / 2);
  const originY = centered ? Math.floor(cellHeight / 2) : cellHeight - 4;
  result[key] = { width, height, rows, cellWidth, cellHeight, originX, originY, metrics, frames };
  console.log(`${key}: ${Object.keys(frames).length} isolated frames, ${cellWidth}x${cellHeight} normalized cells`);
}

const destination = new URL("src/game/data/character-frames.json", root);
const content = JSON.stringify(result) + "\n";
const previous = await readFile(destination, "utf8").catch(() => "");
if (content !== previous) await writeFile(destination, content);
