import type { Decoration, DecorationKind } from "./types";

type PlantPath = { fill: string; d: string };

const plants: Record<DecorationKind, readonly PlantPath[]> = {
  algae: [
    { fill: "#195f57", d: "M8 72V53L3 42V26H8V40L14 49V72ZM23 72V43L16 31V13H21V29L29 40V72ZM35 72V46L41 30V9H46V32L40 49V72Z" },
    { fill: "#51ae7e", d: "M9 67V51L4 41V24H7V40L13 50V67ZM24 66V41L18 30V11H21V29L28 40V66ZM36 66V44L42 29V7H45V31L40 46V66Z" },
  ],
  frond: [
    { fill: "#7e5698", d: "M22 72V30H26V72ZM22 53L5 45V35L22 44ZM26 48L43 38V28L26 40ZM22 40L7 29V19L22 31ZM26 35L40 23V13L26 27ZM22 29L14 16V5L24 20L33 4V14L26 29Z" },
    { fill: "#bf87b0", d: "M21 23L15 11V5L24 18L32 5V12L25 24ZM20 35L9 25V20L22 30ZM27 30L39 17V22L27 35ZM20 48L7 41V36L22 43ZM27 43L42 32V37L27 48Z" },
  ],
  coral: [
    { fill: "#ad6272", d: "M21 72V47L10 39V23H16V36L23 40V17H29V37L35 29V10H41V32L29 49V72ZM12 58L3 51V36H9V48L17 53V72H12ZM31 72V57L41 46V37H47V49L37 60V72Z" },
    { fill: "#eda78c", d: "M23 70V46L12 37V24H15V35L26 44V18H28V44L38 30V11H40V32L28 49V70ZM33 70V58L44 47V38H46V49L36 60V70Z" },
  ],
  fern: [
    { fill: "#285e49", d: "M22 72V40L4 24H0V19H7L24 34L41 19H48V24H44L26 40V72ZM22 57L3 45V34L22 47ZM27 55L46 41V31L27 45ZM22 40L10 25V10L24 28L38 10V24L27 39Z" },
    { fill: "#74a966", d: "M23 70V35H25V70ZM19 46L5 36V32L20 42ZM28 43L43 32V36L28 48ZM18 31L12 21V15L22 29ZM28 28L35 16V22L28 33Z" },
  ],
  bush: [
    { fill: "#214d43", d: "M4 72V57H0V46H7V37H17V30H29V36H39V43H47V57H43V72Z" },
    { fill: "#4c8452", d: "M4 55V46H10V38H20V33H28V39H38V47H44V56H36V62H12V56Z" },
    { fill: "#8eb46d", d: "M11 43H19V38H27V43H22V48H11ZM29 46H37V51H29Z" },
  ],
  tree: [
    { fill: "#694c3b", d: "M20 72V29H27V48L34 41H38L27 55V72ZM20 49L9 39H14L23 46Z" },
    { fill: "#254f43", d: "M4 39V30H0V18H6V10H15V3H31V8H40V16H47V30H42V39H31V44H15V39Z" },
    { fill: "#478056", d: "M5 29V19H11V11H18V6H30V11H37V18H43V28H35V33H17V29Z" },
    { fill: "#86ad65", d: "M12 19V14H20V10H29V15H23V20ZM29 24H37V28H29Z" },
  ],
  conifer: [
    { fill: "#73543b", d: "M21 72V37H27V72Z" },
    { fill: "#244b47", d: "M23 0L33 19H29L39 36H34L46 57H30V62H17V57H1L14 36H8L19 19H14Z" },
    { fill: "#467d67", d: "M23 5L28 17H24L32 32H26L36 49H28V54H10L22 35H16L24 20H20Z" },
    { fill: "#8aaa7b", d: "M23 8L26 16H23L28 26H25L21 19Z" },
  ],
  reed: [
    { fill: "#46715b", d: "M9 72V33H12V72ZM23 72V20H26V72ZM36 72V39H39V72ZM8 67L0 47V36L11 61ZM27 62L45 38V46L27 69ZM20 56L13 33V24L24 52Z" },
    { fill: "#b08a54", d: "M7 35V18H14V35ZM21 23V5H28V23ZM34 41V24H41V41Z" },
    { fill: "#d0b274", d: "M8 20H11V31H8ZM22 7H25V19H22ZM35 26H38V37H35Z" },
  ],
};

export function decorationPaths(kind: DecorationKind): readonly PlantPath[] {
  return plants[kind];
}

const cachedPaths = new Map<string, Path2D>();

export function drawEnvironmentDecoration(context: CanvasRenderingContext2D, item: Decoration, _time: number, _reducedMotion: boolean): void {
  context.save();
  context.translate(item.x, item.y);
  context.scale(item.w / 48, item.h / 72);
  for (const path of decorationPaths(item.kind)) {
    let shape = cachedPaths.get(path.d);
    if (!shape) {
      shape = new Path2D(path.d);
      cachedPaths.set(path.d, shape);
    }
    context.fillStyle = path.fill;
    context.fill(shape);
  }
  context.restore();
}
