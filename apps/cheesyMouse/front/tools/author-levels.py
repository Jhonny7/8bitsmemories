import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1] / 'public' / 'levels'
THEMES = ['garden', 'pantry', 'sewer', 'freezer', 'factory', 'mansion']
LEVELS = [
    ['#####', '#mc.#', '#.#c#', '#..h#', '#####'],
    ['#######', '#m.c..#', '#.###.#', '#...#c#', '###.#.#', '#c..h.#', '#######'],
    ['#########', '#c..#..c#', '#.#.#.#.#', '#.#...#.#', '#c##.##c#', '#...m..h#', '#########'],
    ['#######', '#m.c..#', '#.#t#.#', '#.c.t.#', '#t#.#c#', '#...h.#', '#######'],
    ['#########', '#m..#..c#', '#.#.#.#.#', '#c#...#.#', '#.###t#.#', '#...#...#', '###.#.#.#', '#c....#h#', '#########'],
    ['#######', '#m.R..#', '#.#####', '#c#cD.#', '#.#.#.#', '#...#h#', '#######'],
    ['#########', '#mR.DcU.#', '#######.#', '#cVW.Nc.#', '#.#######', '#.Z.Yc.h#', '#########'],
    ['#######', '#m.c..#', '#####.#', '#.cb..#', '#####.#', '#c...h#', '#######'],
    ['#########', '#m..#..h#', '#.b.c.#.#', '#...#...#', '#.#b#.#.#', '#c......#', '#########'],
    ['#########', '#m.R#..c#', '#...D.#.#', '#b#.#.#.#', '#c..#t..#', '###...#.#', '#c....#h#', '#########'],
    ['#######', '#m.c..#', '###f###', '#c....#', '#.###.#', '#....h#', '#######'],
    ['#######', '#m.f.c#', '#.###.#', '#c.f..#', '#.###f#', '#..c.h#', '#######'],
    ['#########', '#m.>..c.#', '#.#####v#', '#c<...#.#', '#.###.#.#', '#....c.h#', '#########'],
    ['#########', '#m..fc..#', '#.#.###v#', '#c#..f..#', '#.#t#.#.#', '#...#c.h#', '#########'],
    ['#########', '#c.f..#h#', '#.###.#.#', '#m..#c..#', '###f###.#', '#c..>...#', '#.#####.#', '#...c.f.#', '#########'],
    ['#######', '#miiic#', '#.###.#', '#ciii.#', '#.###.#', '#....h#', '#######'],
    ['#########', '#miicii.#', '#.###i#.#', '#.iici..#', '#i###.#i#', '#c.ii..h#', '#########'],
    ['#########', '#m.ib.c.#', '#.##i##.#', '#ciii...#', '#.##.##.#', '#...c..h#', '#########'],
    ['#########', '#miiit.c#', '#.###.#.#', '#c.iii..#', '#t###i#.#', '#..c...h#', '#########'],
    ['#########', '#m.Rii.c#', '#.#i###.#', '#c#iiD..#', '#.##i#i##', '#.b..#c.#', '#.##.#..#', '#c.....h#', '#########'],
    ['#######', '#m.sc.#', '#.###.#', '#c#c..#', '###g###', '#....h#', '#######'],
    ['#########', '#m......#', '#.bp#c..#', '#####g###', '#####.#.#', '#c.....h#', '#########'],
    ['#########', '#m.c#q.c#', '#.#.#.#.#', '#.o.#...#', '#c..#.#.#', '#...#c.h#', '#########'],
    ['#########', '#mcs#...#', '#.###.#.#', '#c..j.c.#', '#.###.#.#', '#...#t.h#', '#########'],
    ['#########', '#mcb.p..#', '###..g###', '#c###.#s#', '#.#.#.#.#', '#.o.#q.c#', '#####g###', '#c.....h#', '#########'],
    ['#######', '#m....#', '#.ac..#', '#.....#', '#.###c#', '#c...h#', '#######'],
    ['#########', '#m.c....#', '#.a...#.#', '#.#.#c#.#', '#.c...#.#', '#.....ch#', '#########'],
    ['#########', '#m.sc...#', '#.###g#.#', '#..ac...#', '#.#..##.#', '#c.....h#', '#########'],
    ['#########', '#mR.#c.q#', '#.#.D.#.#', '#c#aii..#', '#.#..#t.#', '#.of.#c.#', '#.##.#..#', '#c.....h#', '#########'],
    ['#########', '#mcb.p..#', '###..g###', '#c###R.q#', '#.#.#s#.#', '#cDaiic.#', '##f..#t.#', '#o.>...h#', '#########']
]

EXTRA = {
    16: [{'type': 'cheese', 'x': 3, 'y': 1}],
    17: [{'type': 'cheese', 'x': 5, 'y': 2}],
    18: [{'type': 'cheese', 'x': 3, 'y': 3}],
    20: [{'type': 'cheese', 'x': 4, 'y': 1}],
    24: [{'type': 'bridge', 'x': 4, 'y': 3}],
}

ROUTES = {
    26: [(2, 2), (3, 2), (3, 3), (2, 3)],
    27: [(2, 2), (3, 2), (3, 3), (3, 4), (3, 5), (2, 5), (1, 5), (1, 4), (1, 3), (1, 2)],
    28: [(3, 3), (4, 3), (4, 4), (3, 4)],
    29: [(3, 3), (4, 3), (4, 4), (3, 4)],
    30: [(3, 5), (4, 5), (4, 6), (3, 6)],
}

SYMBOLS = {
    'c': ('cheese', None), 'b': ('box', None), 't': ('trap', None),
    's': ('switch', None), 'p': ('plate', None), 'g': ('gate', None),
    'j': ('bridge', None), 'o': ('portal', None), 'q': ('portal', None),
    'a': ('cat', None), 'R': ('key', 'red'), 'D': ('door', 'red'),
    'U': ('key', 'blue'), 'V': ('door', 'blue'), 'N': ('key', 'green'),
    'W': ('door', 'green'), 'Z': ('key', 'yellow'), 'Y': ('door', 'yellow')
}


def author():
    catalog = []
    for index, rows in enumerate(LEVELS):
        number = index + 1
        width = len(rows[0])
        assert all(len(row) == width for row in rows), number
        entities = []
        terrain = []
        start = None
        exit_point = None
        for y, row in enumerate(rows):
            ground = ''
            for x, symbol in enumerate(row):
                ground += symbol if symbol in '#.fi~^v<>' else '~' if symbol == 'j' else '.'
                if symbol == 'm':
                    start = {'x': x, 'y': y}
                if symbol == 'h':
                    exit_point = {'x': x, 'y': y}
                if symbol in SYMBOLS:
                    kind, color = SYMBOLS[symbol]
                    entity = {'id': f'{kind}_{x}_{y}', 'type': kind, 'x': x, 'y': y}
                    if color:
                        entity['color'] = color
                    if kind == 'cat':
                        entity['route'] = [{'x': px, 'y': py} for px, py in ROUTES[number]]
                    entities.append(entity)
            terrain.append(ground)
        for extra in EXTRA.get(number, []):
            if any(e['type'] == extra['type'] and e['x'] == extra['x'] and e['y'] == extra['y'] for e in entities):
                continue
            entities.append({'id': f"{extra['type']}_{extra['x']}_{extra['y']}", **extra})
        portals = [e for e in entities if e['type'] == 'portal']
        if portals:
            for i, entity in enumerate(portals):
                entity['target'] = portals[(i + 1) % len(portals)]['id']
        outputs = [e['id'] for e in entities if e['type'] in ('gate', 'bridge')]
        for entity in entities:
            if entity['type'] in ('switch', 'plate'):
                entity['targets'] = outputs
        if number == 24:
            switch = next(e for e in entities if e['type'] == 'switch')
            switch['targets'] += [e['id'] for e in entities if e['type'] == 'trap']
        if number == 25:
            gates = [e['id'] for e in entities if e['type'] == 'gate']
            next(e for e in entities if e['type'] == 'plate')['targets'] = [gates[0]]
            next(e for e in entities if e['type'] == 'switch')['targets'] = [gates[1]]
        if number == 30:
            next(e for e in entities if e['type'] == 'switch')['targets'] = [e['id'] for e in entities if e['type'] == 'trap']
        world = index // 5 + 1
        level = {
            'schemaVersion': 1, 'id': number, 'nameKey': f'levels.{number}.name',
            'descriptionKey': f'levels.{number}.description', 'world': world,
            'theme': THEMES[world - 1], 'difficulty': min(5, 1 + index // 6),
            'width': width, 'height': len(rows), 'terrain': terrain,
            'start': start, 'exit': exit_point, 'entities': entities,
            'objective': 'collect_all_and_exit', 'rules': {'allowUndo': False},
            'scoring': {'optimalMoves': None, 'twoStarMoves': None},
            'nextLevel': number + 1 if number < 30 else None
        }
        filename = f'level_{number:03}.json'
        (ROOT / filename).write_text(json.dumps(level, indent=2) + '\n')
        catalog.append({key: level[key] for key in ('id', 'nameKey', 'descriptionKey', 'world')} | {'file': filename})
    (ROOT / 'index.json').write_text(json.dumps(catalog, indent=2) + '\n')


if __name__ == '__main__':
    author()
