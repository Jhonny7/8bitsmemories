from collections import deque
import json
from pathlib import Path

from PIL import Image, ImageChops


FRONT = Path(__file__).resolve().parents[2]
FRAME_WIDTH = 320
FRAME_HEIGHT = 192


def silhouettes(image, minimum_area):
    width, height = image.size
    alpha = image.getchannel("A").tobytes()
    seen = bytearray(width * height)
    components = []
    for index, value in enumerate(alpha):
        if value < 50 or seen[index]:
            continue
        queue = deque([index])
        seen[index] = 1
        points = []
        left = right = index % width
        top = bottom = index // width
        while queue:
            current = queue.popleft()
            x, y = current % width, current // width
            points.append(current)
            left, right = min(left, x), max(right, x)
            top, bottom = min(top, y), max(bottom, y)
            for next_y in range(max(0, y - 1), min(height, y + 2)):
                for next_x in range(max(0, x - 1), min(width, x + 2)):
                    neighbor = next_y * width + next_x
                    if alpha[neighbor] >= 50 and not seen[neighbor]:
                        seen[neighbor] = 1
                        queue.append(neighbor)
        if len(points) < minimum_area:
            continue
        bounds = (left, top, right + 1, bottom + 1)
        mask = Image.new("L", (right - left + 1, bottom - top + 1))
        mask_pixels = mask.load()
        for point in points:
            x, y = point % width - left, point // width - top
            mask_pixels[x, y] = alpha[point]
        sprite = image.crop(bounds)
        sprite.putalpha(mask)
        components.append((bounds, sprite))
    return components


def size_in_tiles(species, world):
    sizes = {
        "trex": 3, "mammuthus": 2, "mastodon": 2, "brown_bear": 1,
        "arctodus": 1.5, "wolf": 0.8, "wild_boar": 0.75, "european_bison": 1.4,
        "bison": 1.4, "lynx": 0.65, "beaver": 0.45, "red_fox": 0.55,
        "red_deer": 1.5, "roe_deer": 1, "aurochs": 1.5, "equus": 1.3,
        "megaloceros": 2, "glyptodon": 0.9, "coelodonta": 1.5,
        "smilodon": 1, "aenocyon": 0.9, "meganeura": 0.6, "arthropleura": 0.6,
        "pulmonoscorpius": 0.55, "hylonomus": 0.35, "westlothiana": 0.35,
        "eryops": 0.7, "ophiacodon": 0.7, "edaphosaurus": 1,
        "proterogyrinus": 0.55, "pederpes": 0.45, "scutosaurus": 1.1,
        "inostrancevia": 1.2, "dimetrodon": 1.2, "moschops": 1.2,
        "estemmenosuchus": 1.2, "biarmosuchus": 0.8, "cotylorhynchus": 1.2,
        "gorgonops": 1, "pareiasaurus": 1, "helicoprion": 0.9,
        "coelophysis": 1, "placerias": 1.1, "postosuchus": 1.2,
        "plateosaurus": 2, "eoraptor": 0.7, "herrerasaurus": 1.3,
        "desmatosuchus": 1, "tanystropheus": 0.7, "nothosaurus": 0.8,
        "shonisaurus": 1.2, "ceratosaurus": 2, "stegosaurus": 1.8,
        "diplodocus": 3, "allosaurus": 2.5, "brachiosaurus": 4,
        "compsognathus": 0.5, "archaeopteryx": 0.65, "megalosaurus": 2,
        "plesiosaurus": 1.2, "dilophosaurus": 1.7, "gastonia": 1.2,
        "iguanocolossus": 2, "utahraptor": 1.8, "iguanodon": 2,
        "ouranosaurus": 2, "deinonychus": 1.2, "baryonyx": 2,
        "polacanthus": 1.2, "eotyrannus": 1.4, "acrocanthosaurus": 2.5,
        "spinosaurus": 3, "carcharodontosaurus": 3, "sarcosuchus": 1,
        "suchomimus": 2.2, "nigersaurus": 2.2, "paralititan": 3.5,
        "lurdusaurus": 1.8, "kryptops": 1.6, "rebbachisaurus": 3,
        "triceratops": 2, "ankylosaurus": 1.5, "parasaurolophus": 2.5,
        "pachycephalosaurus": 1.5, "edmontosaurus": 2.2, "quetzalcoatlus": 2,
        "mosasaurus": 1.6, "velociraptor": 0.8, "beelzebufo": 0.45,
        "propalaeotherium": 0.7, "lophiodon": 1.1, "gastornis": 1.8,
        "ambulocetus": 0.7, "basilosaurus": 1.5, "hyaenodon": 1,
        "arsinoitherium": 1.8, "uintatherium": 1.8, "andrewsarchus": 1.3,
        "megacerops": 1.8, "astrapotherium": 1.6, "miotypotherium": 0.55,
        "kelenken": 2, "megatherium": 2, "macrauchenia": 1.6,
        "thylacosmilus": 0.9, "argentavis": 1.5, "deinotherium": 2.5,
        "chalicotherium": 1.5, "amphicyon": 1.1,
    }
    if species in sizes:
        return sizes[species]
    return 0.45 if world in ("ediacaran", "cambrian") else 0.65


def rebuild_enemies():
    geometry = {}
    layouts = {}
    source_directory = FRONT / "artifacts/sprites/enemy-atlases"
    for path in sorted((FRONT / "src/game/data").glob("[0-9][0-9]-*.json")):
        mission = json.loads(path.read_text())[0]
        world = mission["worldKey"]
        species_list = list(dict.fromkeys(enemy["species"] for enemy in mission["enemies"]))
        source = Image.open(source_directory / f"{world}.png").convert("RGBA")
        components = silhouettes(source, 80)
        columns = [[] for _ in range(4)]
        for bounds, sprite in components:
            center_x = (bounds[0] + bounds[2]) / 2
            column = min(3, int(center_x / source.width * 4))
            columns[column].append((bounds, sprite))
        if any(len(column) != 10 for column in columns):
            raise ValueError(f"{world}: expected ten complete silhouettes per column")
        for column in columns:
            column.sort(key=lambda item: (item[0][1] + item[0][3]) / 2)
        for row, species in enumerate(species_list):
            frames = [column[row][1] for column in columns]
            visible_width = max(frame.width for frame in frames)
            visible_height = max(frame.height for frame in frames)
            if visible_width > FRAME_WIDTH - 4 or visible_height > FRAME_HEIGHT - 8:
                raise ValueError(f"{world}/{species}: silhouette exceeds canvas")
            strip = Image.new("RGBA", (FRAME_WIDTH * 4, FRAME_HEIGHT))
            for index, frame in enumerate(frames):
                offset = (index * FRAME_WIDTH + (FRAME_WIDTH - frame.width) // 2, FRAME_HEIGHT - 4 - frame.height)
                strip.alpha_composite(frame, offset)
            for index in range(3):
                first = strip.crop((index * FRAME_WIDTH, 0, (index + 1) * FRAME_WIDTH, FRAME_HEIGHT))
                second = strip.crop(((index + 1) * FRAME_WIDTH, 0, (index + 2) * FRAME_WIDTH, FRAME_HEIGHT))
                if not ImageChops.difference(first, second).getbbox():
                    raise ValueError(f"{world}/{species}: adjacent frames are identical")
            strip.save(FRONT / f"public/assets/enemies/{world}/{species}.png")
            candidate = {"tilesHigh": size_in_tiles(species, world), "aspect": round(visible_width / visible_height, 4)}
            geometry.setdefault(species, candidate)
            layouts[f"{world}/{species}"] = {"w": visible_width, "h": visible_height}
        print(f"{world}: 40 complete silhouettes; ten sheets rebuilt")
    destination = FRONT / "src/game/data/sprite-geometry.json"
    destination.write_text(json.dumps(geometry, ensure_ascii=False, indent=2) + "\n")
    (FRONT / "src/game/data/sprite-frames.json").write_text(json.dumps(layouts, indent=2) + "\n")


def rebuild_chrono():
    source = Image.open(FRONT / "public/art/dino.png").convert("RGBA")
    components = silhouettes(source, 5000)
    columns = [[] for _ in range(6)]
    for bounds, sprite in components:
        center_x = (bounds[0] + bounds[2]) / 2
        columns[min(5, int(center_x / source.width * 6))].append((bounds, sprite))
    if any(len(column) != 5 for column in columns):
        raise ValueError("Chrono: expected thirty complete silhouettes")
    for column in columns:
        column.sort(key=lambda item: item[0][1])
    result = Image.new("RGBA", (1152, 720))
    for column, frames in enumerate(columns):
        for row, (_, sprite) in enumerate(frames):
            result.alpha_composite(sprite, (column * 192 + (192 - sprite.width) // 2, row * 144 + 140 - sprite.height))
    result.save(FRONT / "public/art/dino-frames.png")
    print("Chrono: thirty full silhouettes packed into 6×5, fixed foot baseline")


rebuild_enemies()
rebuild_chrono()
