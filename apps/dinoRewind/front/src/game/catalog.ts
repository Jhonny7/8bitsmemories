import ediacaran from "./data/01-ediacaran.json";
import cambrian from "./data/02-cambrian.json";
import ordovician from "./data/03-ordovician.json";
import silurian from "./data/04-silurian.json";
import devonian from "./data/05-devonian.json";
import carboniferous from "./data/06-carboniferous.json";
import permian from "./data/07-permian.json";
import triassic from "./data/08-triassic.json";
import jurassic from "./data/09-jurassic.json";
import earlyCretaceous from "./data/10-earlyCretaceous.json";
import middleCretaceous from "./data/11-middleCretaceous.json";
import lateCretaceous from "./data/12-lateCretaceous.json";
import paleogene from "./data/13-paleogene.json";
import neogene from "./data/14-neogene.json";
import quaternary from "./data/15-quaternary.json";
import holocene from "./data/16-holocene.json";
import worldDefinitions from "./data/worlds.json";
import english from "./locales/en.json";
import { decorationKindsForWorld, supportsClouds, supportsVines } from "./environment";
import type {
  CampaignProgress,
  Difficulty,
  GameResult,
  Mission,
  MissionProgress,
  WorldDefinition,
} from "./types";

const worldKeys = [
  "ediacaran", "cambrian", "ordovician", "silurian", "devonian", "carboniferous",
  "permian", "triassic", "jurassic", "earlyCretaceous", "middleCretaceous",
  "lateCretaceous", "paleogene", "neogene", "quaternary", "holocene",
];
const bossKinds = [
  "kimberella", "anomalocaris", "orthocone", "pterygotus", "dunkleosteus", "arthropleura",
  "inostrancevia", "postosuchus", "allosaurus", "utahraptor", "spinosaurus", "trex",
  "gastornis", "kelenken", "smilodon", "brown_bear",
];
const bossMissions = Array.from({ length: 16 }, (_, index) => index + 1);
const difficulties: Difficulty[] = ["adventure", "classic", "expert"];
const surfaces = ["rock", "sand", "wood", "mud", "ice", "hot", "flatRock"];
const nativeSpecies = [
  ["dickinsonia", "spriggina", "kimberella", "tribrachidium", "charniodiscus", "pteridinium", "rangea", "yorgia", "ikaria", "parvancorina"],
  ["anomalocaris", "hallucigenia", "opabinia", "pikaia", "wiwaxia", "marrella", "trilobite", "sidneyia", "leanchoilia", "ottoia"],
  ["orthoceratida", "asaphus", "isotelus", "arandaspis", "cyclonema", "orthis", "diplograptus", "endoceras", "megalaspides", "neseuretus"],
  ["eurypterid", "pterygotus", "cephalaspis", "thelodus", "climatius", "acanthodes", "scyphocrinites", "pentamerus", "cyrtoceras", "encrinurus"],
  ["cladoselache", "dunkleosteus", "tiktaalik", "eusthenopteron", "bothriolepis", "hyneria", "ichthyostega", "coccosteus", "placoderm", "goniatite"],
  ["meganeura", "arthropleura", "pulmonoscorpius", "hylonomus", "eryops", "ophiacodon", "edaphosaurus", "westlothiana", "proterogyrinus", "pederpes"],
  ["scutosaurus", "inostrancevia", "dimetrodon", "moschops", "estemmenosuchus", "biarmosuchus", "cotylorhynchus", "gorgonops", "pareiasaurus", "helicoprion"],
  ["coelophysis", "placerias", "postosuchus", "plateosaurus", "eoraptor", "herrerasaurus", "desmatosuchus", "tanystropheus", "nothosaurus", "shonisaurus"],
  ["ceratosaurus", "stegosaurus", "diplodocus", "allosaurus", "brachiosaurus", "compsognathus", "archaeopteryx", "megalosaurus", "plesiosaurus", "dilophosaurus"],
  ["gastonia", "iguanocolossus", "utahraptor", "iguanodon", "ouranosaurus", "deinonychus", "baryonyx", "polacanthus", "eotyrannus", "acrocanthosaurus"],
  ["spinosaurus", "carcharodontosaurus", "sarcosuchus", "suchomimus", "nigersaurus", "ouranosaurus", "paralititan", "lurdusaurus", "kryptops", "rebbachisaurus"],
  ["triceratops", "ankylosaurus", "trex", "parasaurolophus", "pachycephalosaurus", "edmontosaurus", "quetzalcoatlus", "mosasaurus", "velociraptor", "beelzebufo"],
  ["propalaeotherium", "lophiodon", "gastornis", "ambulocetus", "basilosaurus", "hyaenodon", "arsinoitherium", "uintatherium", "andrewsarchus", "megacerops"],
  ["astrapotherium", "miotypotherium", "kelenken", "megatherium", "macrauchenia", "thylacosmilus", "argentavis", "deinotherium", "chalicotherium", "amphicyon"],
  ["mammuthus", "bison", "smilodon", "megaloceros", "glyptodon", "coelodonta", "arctodus", "mastodon", "aenocyon", "equus"],
  ["wolf", "brown_bear", "wild_boar", "european_bison", "lynx", "beaver", "red_fox", "red_deer", "roe_deer", "aurochs"],
];

export function enemySpeciesForWorld(worldId: number): readonly string[] {
  return nativeSpecies[worldId - 1] ?? [];
}
const ageRanges = [
  [538, 635], [485, 539], [444, 485], [419, 444], [359, 419], [299, 359],
  [252, 299], [201, 252], [145, 201], [100.5, 145], [93.9, 100.5], [66, 93.9],
  [23, 66], [2.58, 23], [0.0117, 2.58], [0, 0.0117],
];

type DataRecord = Record<string, unknown>;

function isRecord(value: unknown): value is DataRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function within(value: unknown, minimum: number, maximum: number): value is number {
  return isNumber(value) && value >= minimum && value <= maximum;
}

function enumValue(value: unknown, values: readonly string[]): boolean {
  return typeof value === "string" && values.includes(value);
}

function point(value: unknown, width: number): value is DataRecord {
  return isRecord(value) && within(value.x, 0, width) && within(value.y, 0, 270);
}

function rectangle(value: unknown, width: number): value is DataRecord {
  return point(value, width) && within(value.w, 1, width)
    && within(value.h, 1, 270) && Number(value.x) + Number(value.w) <= width
    && Number(value.y) + Number(value.h) <= 300;
}

function waterRectangle(value: unknown, width: number): value is DataRecord {
  return isRecord(value) && within(value.x, 0, width) && within(value.y, -270, 270)
    && within(value.w, 1, width) && within(value.h, 1, 570)
    && Number(value.x) + Number(value.w) <= width
    && Number(value.y) + Number(value.h) <= 300;
}

function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string")
    && new Set(value).size === value.length;
}

function validateWorlds(input: unknown): string[] {
  const issues: string[] = [];
  if (!Array.isArray(input) || input.length !== 16) return ["worlds: expected sixteen worlds"];
  let firstMission = 1;
  input.forEach((value: unknown, index) => {
    const path = `worlds[${index}]`;
    if (!isRecord(value)) {
      issues.push(`${path}: expected object`);
      return;
    }
    const id = index + 1;
    const count = 1;
    if (value.id !== id || value.key !== worldKeys[index]) issues.push(`${path}: invalid identity`);
    if (value.firstMission !== firstMission || value.count !== count) issues.push(`${path}: invalid mission range`);
    if (value.boss !== bossKinds[index]) issues.push(`${path}: invalid boss`);
    for (const field of ["name", "era", "age"]) {
      if (value[`${field}Key`] !== `worlds.w${id}.${field}`) issues.push(`${path}.${field}Key: invalid translation key`);
    }
    if (typeof value.region !== "string" || !value.region.trim()) issues.push(`${path}.region: required`);
    if (!isRecord(value.palette)) issues.push(`${path}.palette: required`);
    else {
      const palette = value.palette;
      for (const key of ["sky", "far", "near", "ground", "accent", "water"]) {
        if (typeof palette[key] !== "string" || !/^#[0-9a-f]{6}$/i.test(String(palette[key]))) {
          issues.push(`${path}.palette.${key}: expected RGB color`);
        }
      }
    }
    firstMission += count;
  });
  return issues;
}

export function validateMissionCatalog(input: unknown): string[] {
  const issues: string[] = [];
  if (!Array.isArray(input)) return ["missions: expected array"];
  if (input.length !== 16) issues.push("missions: expected sixteen missions");
  const ids = new Set<number>();
  input.forEach((value: unknown, index) => {
    const path = `missions[${index}]`;
    const require = (condition: boolean, field: string, reason: string) => {
      if (!condition) issues.push(`${path}.${field}: ${reason}`);
    };
    if (!isRecord(value)) {
      issues.push(`${path}: expected object`);
      return;
    }
    const id = isNumber(value.id) ? value.id : Number.NaN;
    const wi = id;
    const first = id;
    require(Number.isInteger(value.id) && id === index + 1 && !ids.has(id), "id", "expected unique ordered identity");
    ids.add(id);
    require(value.world === wi && value.worldKey === worldKeys[wi - 1], "world", "inconsistent world");
    require(value.missionNumber === id - first + 1, "missionNumber", "inconsistent position");
    require(value.nameKey === `missions.m${id}.name`, "nameKey", "invalid translation key");
    require(value.objectiveKey === `missions.m${id}.objective`, "objectiveKey", "invalid translation key");
    require(typeof value.design === "string" && value.design.length > 15, "design", "required authored composition");
    const world = worldDefinitions[wi - 1];
    require(Boolean(world) && value.region === world?.region, "region", "incompatible region");
    const ageRange = ageRanges[wi - 1];
    require(Boolean(ageRange) && within(value.ageMa, ageRange?.[0] ?? 0, ageRange?.[1] ?? 0), "ageMa", "outside world period");
    const isBoss = bossMissions.includes(id);
    require(within(value.width, 1500, 50000), "width", "outside campaign range");
    const width = isNumber(value.width) ? value.width : 50000;
    require(value.groundY === 240, "groundY", "expected baseline 240");
    require(point(value.playerStart, width), "playerStart", "invalid coordinates");
    require(point(value.goal, width), "goal", "invalid coordinates");
    require(within(value.timeLimit, 300, 420), "timeLimit", "outside 300–420 seconds");
    require(within(value.timeCap, isNumber(value.timeLimit) ? value.timeLimit : Number.POSITIVE_INFINITY, 420), "timeCap", "invalid clock cap");
    require(within(value.medalTime, 1, isNumber(value.timeLimit) ? value.timeLimit - 1 : 0), "medalTime", "invalid remaining-time target");
    if (value.breathing !== undefined) {
      require(isRecord(value.breathing), "breathing", "expected object");
      if (isRecord(value.breathing)) {
        require(within(value.breathing.capacity, 4, 30), "breathing.capacity", "outside 4–30 seconds");
        require(within(value.breathing.refillRate, 1, 20), "breathing.refillRate", "outside 1–20 seconds per second");
      }
    }
    require(enumValue(value.weather, ["clear", "rain", "mist", "sandstorm", "ash", "snow"]), "weather", "unknown weather");
    require(within(value.wind, -60, 60), "wind", "outside playable range");
    require(enumValue(value.power, ["bubble", "slow", "dash"]), "power", "unknown power");
    if (value.powers !== undefined) {
      require(
        strings(value.powers) && value.powers.length > 0
          && new Set(value.powers).size === value.powers.length
          && value.powers.every((power) => ["bubble", "slow", "dash"].includes(power))
          && value.powers.includes(String(value.power)),
        "powers",
        "invalid selectable power set",
      );
    }
    const array = (field: string, validate: (entry: DataRecord, entryPath: string) => void, optional = false) => {
      const entries = value[field];
      if (optional && entries === undefined) return [];
      require(Array.isArray(entries), field, "expected array");
      if (!Array.isArray(entries)) return [];
      const entityIds = new Set<string>();
      entries.forEach((entry: unknown, entryIndex: number) => {
        const entryPath = `${field}[${entryIndex}]`;
        if (!isRecord(entry)) {
          require(false, entryPath, "expected object");
          return;
        }
        if ("id" in entry) {
          require(typeof entry.id === "string" && entry.id.length > 0 && !entityIds.has(String(entry.id)), `${entryPath}.id`, "expected unique nonempty identity");
          entityIds.add(String(entry.id));
        }
        validate(entry, entryPath);
      });
      return entries.filter(isRecord);
    };
    array("platforms", (entry, p) => {
      require(rectangle(entry, width), p, "invalid rectangle");
      require(typeof entry.id === "string", `${p}.id`, "required");
      require(enumValue(entry.kind, ["solid", "oneWay", "moving", "crumble", ...(supportsClouds(wi) ? ["cloud"] : [])]), `${p}.kind`, "unknown or incompatible platform");
      require(enumValue(entry.surface, surfaces), `${p}.surface`, "unknown surface");
      if (entry.kind === "cloud" && Array.isArray(value.waters)) {
        require(!value.waters.filter(isRecord).some((water) => Number(entry.x) < Number(water.x) + Number(water.w)
          && Number(entry.x) + Number(entry.w) > Number(water.x) && Number(entry.y) >= Number(water.y)
          && Number(entry.y) < Number(water.y) + Number(water.h)), p, "cloud must be above water");
      }
      if (entry.kind === "moving") {
        require(isRecord(entry.motion), `${p}.motion`, "required");
        if (isRecord(entry.motion)) {
          require(enumValue(entry.motion.axis, ["x", "y"]) && within(entry.motion.distance, 1, 120)
            && within(entry.motion.period, 0.5, 30) && within(entry.motion.phase, 0, 30), `${p}.motion`, "invalid movement");
        }
      } else require(entry.motion === undefined, `${p}.motion`, "only moving platforms may move");
      if (entry.kind === "crumble") require(within(entry.delay, 0.4, 10), `${p}.delay`, "invalid crumble delay");
    });
    const enemies = array("enemies", (entry, p) => {
      require(point(entry, width), p, "invalid coordinates");
      require(typeof entry.id === "string", `${p}.id`, "required");
      require(enumValue(entry.kind, ["walker", "swimmer", "flyer", "charger", "jumper", "ambusher"]), `${p}.kind`, "unknown behavior");
      require(enumValue(entry.species, nativeSpecies[wi - 1] ?? []), `${p}.species`, "species incompatible with region and age");
      require(within(entry.patrol, 0, 500) && within(entry.speed, 0, 180) && within(entry.period, 0.5, 30), p, "invalid movement timing");
      if (entry.chargeDirection !== undefined) {
        require(entry.kind === "charger" && (entry.chargeDirection === -1 || entry.chargeDirection === 1), `${p}.chargeDirection`, "only chargers may use a configured direction");
      }
      if (entry.attack !== undefined) {
        require(isRecord(entry.attack), `${p}.attack`, "expected object");
        if (isRecord(entry.attack)) {
          require(enumValue(entry.attack.projectile, ["branch", "bubble", "fossil"]), `${p}.attack.projectile`, "unknown projectile");
          require(within(entry.attack.period, 1, 20) && within(entry.attack.speed, 20, 220), `${p}.attack`, "invalid attack timing or speed");
        }
      }
    });
    const enemySpecies = new Set(enemies.map((enemy) => enemy.species).filter((species): species is string => typeof species === "string"));
    require(enemySpecies.size >= 10, "enemies", "expected at least ten historically compatible enemy species");
    array("hazards", (entry, p) => {
      require(rectangle(entry, width), p, "invalid rectangle");
      require(typeof entry.id === "string", `${p}.id`, "required");
      require(enumValue(entry.kind, ["spikes", "geyser", "gas", "falling", "lava"]), `${p}.kind`, "unknown hazard");
      require(within(entry.period, 0.5, 30) && within(entry.phase, 0, 30), p, "invalid hazard timing");
    });
    array("waters", (entry, p) => {
      require(waterRectangle(entry, width), p, "invalid rectangle");
      require(within(entry.currentX, -65, 65) && within(entry.currentY, -65, 65), p, "current overwhelms swimming");
    });
    array("airPockets", (entry, p) => require(rectangle(entry, width), p, "invalid rectangle"));
    const collectibles = array("collectibles", (entry, p) => {
      require(point(entry, width), p, "invalid coordinates");
      require(typeof entry.id === "string", `${p}.id`, "required");
      require(enumValue(entry.kind, ["fossil", "clock5", "clock10", "shield", "energy"]), `${p}.kind`, "unknown collectible");
    });
    const fossilIds = collectibles.filter((entry) => entry.kind === "fossil").map((entry) => entry.id).sort();
    require(JSON.stringify(fossilIds) === JSON.stringify(["f1", "f2", "f3"]), "collectibles", "expected exactly fossils f1, f2, f3");
    require(collectibles.some((entry) => entry.kind === "clock5" || entry.kind === "clock10"), "collectibles", "expected optional clock");
    const switches = array("switches", (entry, p) => {
      require(rectangle(entry, width), p, "invalid rectangle");
      require(typeof entry.id === "string", `${p}.id`, "required");
      require(enumValue(entry.kind, ["touch", "attack", "pressure"]), `${p}.kind`, "unknown switch");
    });
    const switchIds = new Set(switches.map((entry) => entry.id));
    const validReferences = (references: unknown) => strings(references) && references.length > 0
      && references.every((reference) => switchIds.has(reference));
    array("mechanisms", (entry, p) => {
      require(rectangle(entry, width), p, "invalid rectangle");
      require(typeof entry.id === "string", `${p}.id`, "required");
      require(enumValue(entry.kind, ["gate", "bridge"]), `${p}.kind`, "unknown mechanism");
      require(validReferences(entry.switchIds), `${p}.switchIds`, "missing, duplicate or unknown switch");
    });
    const checkpoints = array("checkpoints", (entry, p) => require(point(entry, width), p, "invalid coordinates"));
    require(checkpoints.length >= 2, "checkpoints", "expected at least two safe points");
    array("movables", (entry, p) => {
      require(rectangle(entry, width), p, "invalid rectangle");
      require(typeof entry.id === "string", `${p}.id`, "required");
    }, true);
    array("breakables", (entry, p) => {
      require(rectangle(entry, width), p, "invalid rectangle");
      require(typeof entry.id === "string", `${p}.id`, "required");
      require(enumValue(entry.kind, ["crate", "rock"]), `${p}.kind`, "unknown breakable");
    }, true);
    array("decorations", (entry, p) => {
      require(rectangle(entry, width), p, "invalid rectangle");
      require(typeof entry.id === "string", `${p}.id`, "required");
      require(enumValue(entry.kind, decorationKindsForWorld(wi)), `${p}.kind`, "plant incompatible with period");
      require(within(entry.w, 4, 240) && within(entry.h, 4, 240), p, "outside decoration size range");
    }, true);
    array("gaps", (entry, p) => {
      require(typeof entry.id === "string", `${p}.id`, "required");
      require(within(entry.x, 0, width) && within(entry.w, 12, width)
        && Number(entry.x) + Number(entry.w) <= width, p, "invalid gap");
      const safePoints = [value.playerStart, value.goal, ...checkpoints].filter(isRecord);
      require(safePoints.every((location) => Number(location.x) + 18 < Number(entry.x)
        || Number(location.x) - 18 > Number(entry.x) + Number(entry.w)), p, "gap overlaps a safe point");
    }, true);
    array("vines", (entry, p) => {
      require(supportsVines(wi), p, "vines incompatible with period");
      require(typeof entry.id === "string" && point(entry, width), p, "invalid vine anchor");
      require(within(entry.length, 24, 240) && Number(entry.y) + Number(entry.length) <= 270, `${p}.length`, "invalid vine length");
      require(within(entry.amplitude, 0, Math.min(100, Number(entry.length) * 0.8))
        && Number(entry.x) - Number(entry.amplitude) >= 12
        && Number(entry.x) + Number(entry.amplitude) <= width - 12, `${p}.amplitude`, "swing exceeds bounds");
      require(within(entry.period, 1, 20) && within(entry.phase, 0, 30), p, "invalid swing timing");
    }, true);
    if (isBoss) {
      require(isRecord(value.boss), "boss", "required world guardian");
      if (isRecord(value.boss)) {
        const boss = value.boss;
        require(point(boss, width), "boss", "invalid coordinates");
        require(boss.kind === bossKinds[wi - 1], "boss.kind", "incorrect world guardian");
        require(Number.isInteger(boss.health) && within(boss.health, 1, 30), "boss.health", "invalid health");
        require(within(boss.arenaStart, 0, width) && within(boss.arenaEnd, isNumber(boss.arenaStart) ? boss.arenaStart + 200 : width + 1, width), "boss.arena", "invalid arena");
        require(within(boss.period, 1, 15), "boss.period", "invalid attack period");
        require(validReferences(boss.switchIds), "boss.switchIds", "missing, duplicate or unknown switch");
        if (boss.core !== undefined) require(typeof boss.core === "boolean", "boss.core", "expected boolean");
        if (boss.roar !== undefined) {
          require(isRecord(boss.roar), "boss.roar", "expected object");
          if (isRecord(boss.roar)) {
            require(enumValue(boss.roar.environment, ["aquatic", "ground", "canopy", "ice"]), "boss.roar.environment", "unknown encounter environment");
            require(within(boss.roar.range, 48, 320), "boss.roar.range", "outside 48–320 pixels");
            require(within(boss.roar.verticalTolerance, 12, 200), "boss.roar.verticalTolerance", "outside 12–200 pixels");
            require(Number.isInteger(boss.roar.hits) && within(boss.roar.hits, 2, 12), "boss.roar.hits", "outside 2–12 roars");
            require(within(boss.roar.minimumHeight, 0, 160), "boss.roar.minimumHeight", "outside stage height");
          }
        }
      }
    } else require(value.boss === null, "boss", "guardian belongs to another mission");
    if (value.chase !== null) {
      require(isRecord(value.chase), "chase", "expected object or null");
      if (isRecord(value.chase)) {
        require(enumValue(value.chase.kind, ["wave", "collapse", "fire", "avalanche"])
          && within(value.chase.speed, 1, 110) && within(value.chase.startDelay, 1, 30), "chase", "invalid pursuit");
      }
    }
    if (value.waterLevel !== null) {
      require(isRecord(value.waterLevel), "waterLevel", "expected object or null");
      if (isRecord(value.waterLevel)) {
        require(within(value.waterLevel.amplitude, 1, 40) && within(value.waterLevel.period, 2, 30), "waterLevel", "invalid tide");
      }
    }
  });
  return issues;
}

const definitions: unknown = [
  ...ediacaran, ...cambrian, ...ordovician, ...silurian, ...devonian, ...carboniferous,
  ...permian, ...triassic, ...jurassic, ...earlyCretaceous, ...middleCretaceous,
  ...lateCretaceous, ...paleogene, ...neogene, ...quaternary, ...holocene,
];
const worldIssues = validateWorlds(worldDefinitions);
const missionIssues = validateMissionCatalog(definitions);
if (worldIssues.length || missionIssues.length) {
  throw new Error([...worldIssues, ...missionIssues].join("\n"));
}

export const WORLDS: WorldDefinition[] = worldDefinitions as WorldDefinition[];
export const MISSIONS: Mission[] = definitions as Mission[];

export function missionById(id: number): Mission | undefined {
  return Number.isInteger(id) && id > 0 && id <= MISSIONS.length ? MISSIONS[id - 1] : undefined;
}

export function progressIdForMission(id: number): string {
  return String(100 + id);
}

export function progressForMission(progress: CampaignProgress, id: number): CampaignProgress[string] {
  return progress[progressIdForMission(id)];
}

export function worldById(id: number): WorldDefinition | undefined {
  return Number.isInteger(id) && id > 0 && id <= WORLDS.length ? WORLDS[id - 1] : undefined;
}

export function isUnlocked(progress: CampaignProgress, id: number, difficulty: Difficulty): boolean {
  if (!missionById(id) || !difficulties.includes(difficulty)) return false;
  return id === 1 || (progressForMission(progress, id - 1)?.[difficulty]?.stars ?? 0) > 0;
}

function mergeMissionProgress(a: MissionProgress | undefined, b: MissionProgress): MissionProgress {
  return {
    stars: Math.max(a?.stars ?? 0, b.stars),
    bestRemainingMs: Math.max(a?.bestRemainingMs ?? 0, b.bestRemainingMs),
    fossils: [...new Set([...(a?.fossils ?? []), ...b.fossils])].sort(),
    core: Boolean(a?.core || b.core),
  };
}

export function completeMission(progress: CampaignProgress, result: GameResult): CampaignProgress {
  const mission = missionById(result.missionId);
  if (!mission || !result.won || result.reason !== null || !difficulties.includes(result.difficulty)
    || !Number.isFinite(result.remainingMs) || result.remainingMs <= 0
    || Boolean(mission.boss && mission.boss.core !== false && !result.core)) return progress;
  const allowedFossils = new Set(mission.collectibles.filter((entry) => entry.kind === "fossil").map((entry) => entry.id));
  const fossils = [...new Set(result.fossils.filter((id) => allowedFossils.has(id)))].sort();
  const remainingMs = Math.min(Math.floor(result.remainingMs), mission.timeCap * 1000);
  if (remainingMs <= 0) return progress;
  const entry: MissionProgress = {
    stars: 1 + Number(fossils.length === 3) + Number(remainingMs >= mission.medalTime * 1000),
    bestRemainingMs: remainingMs,
    fossils,
    core: Boolean(mission.boss && mission.boss.core !== false && result.core),
  };
  const key = progressIdForMission(mission.id);
  return {
    ...progress,
    [key]: {
      ...progress[key],
      [result.difficulty]: mergeMissionProgress(progress[key]?.[result.difficulty], entry),
    },
  };
}

export function mergeProgress(a: CampaignProgress, b: CampaignProgress): CampaignProgress {
  const merged: CampaignProgress = {};
  const oldRanges = [
    [1, 7], [8, 14], [15, 21], [22, 28], [29, 36], [37, 44], [45, 52],
    [53, 60], [61, 68], [69, 76], [77, 84], [85, 92], [93, 100],
  ];
  const oldWorldToNew = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15];
  const normalize = (source: CampaignProgress) => {
    for (const [id, byDifficulty] of Object.entries(source)) {
      const numericId = Number(id);
      if (numericId >= 101 && numericId <= 116) {
        const target = { ...merged[id] };
        for (const difficulty of difficulties) {
          const entry = byDifficulty[difficulty];
          if (entry) target[difficulty] = mergeMissionProgress(target[difficulty], entry);
        }
        merged[id] = target;
        continue;
      }
      const oldWorld = oldRanges.findIndex(([first, last]) => numericId >= first && numericId <= last);
      const missionId = oldWorld < 0 ? numericId : oldWorldToNew[oldWorld];
      if (oldWorld < 0 && (numericId < 1 || numericId > 100)) continue;
      const targetId = progressIdForMission(missionId);
      const target = { ...merged[targetId] };
      for (const difficulty of difficulties) {
        const entry = byDifficulty[difficulty];
        if (entry) target[difficulty] = mergeMissionProgress(target[difficulty], entry);
      }
      merged[targetId] = target;
    }
  };
  normalize(a);
  normalize(b);
  return merged;
}

export function speciesLabelKey(species: string): string | undefined {
  return Object.hasOwn(english.species, species) ? `species.${species}` : undefined;
}
