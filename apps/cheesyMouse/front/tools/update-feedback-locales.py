import json
from pathlib import Path

TEXT = {
    'en': ['Steps', 'Best: {{count}} steps', 'Previous record: {{count}} moves', 'Movement joystick', 'Drag and hold to walk. Release to stop. You can also hold the arrow keys.', 'Hold the joystick or an arrow key to walk; release to stop.', 'Three stars: {{count}} steps', 'Two stars: {{count}} steps', '{{collected}} of {{total}} cheeses, {{moves}} steps', '{{count}} steps', 'Joystick & swipe', 'Joystick', 'Optimal route: {{count}} steps. {{states}} states explored.'],
    'es': ['Pasos', 'Récord: {{count}} pasos', 'Récord anterior: {{count}} movimientos', 'Joystick de movimiento', 'Arrastra y mantén para caminar. Suelta para detenerte. También puedes mantener las flechas del teclado.', 'Mantén el joystick o una flecha para caminar; suelta para detenerte.', 'Tres estrellas: {{count}} pasos', 'Dos estrellas: {{count}} pasos', '{{collected}} de {{total}} quesos, {{moves}} pasos', '{{count}} pasos', 'Joystick y deslizamiento', 'Joystick', 'Ruta óptima: {{count}} pasos. {{states}} estados explorados.'],
    'pt': ['Passos', 'Recorde: {{count}} passos', 'Recorde anterior: {{count}} movimentos', 'Joystick de movimento', 'Arraste e segure para caminhar. Solte para parar. Também pode segurar as setas.', 'Segure o joystick ou uma seta para caminhar; solte para parar.', 'Três estrelas: {{count}} passos', 'Duas estrelas: {{count}} passos', '{{collected}} de {{total}} queijos, {{moves}} passos', '{{count}} passos', 'Joystick e deslizar', 'Joystick', 'Rota ideal: {{count}} passos. {{states}} estados explorados.'],
    'de': ['Schritte', 'Rekord: {{count}} Schritte', 'Bisheriger Rekord: {{count}} Züge', 'Bewegungsjoystick', 'Ziehen und halten zum Gehen. Loslassen zum Anhalten. Auch die Pfeiltasten können gehalten werden.', 'Joystick oder Pfeiltaste zum Gehen halten; zum Anhalten loslassen.', 'Drei Sterne: {{count}} Schritte', 'Zwei Sterne: {{count}} Schritte', '{{collected}} von {{total}} Käsen, {{moves}} Schritte', '{{count}} Schritte', 'Joystick und Wischen', 'Joystick', 'Optimaler Weg: {{count}} Schritte. {{states}} Zustände untersucht.'],
    'ja': ['歩数', '最短: {{count}}歩', '以前の記録: {{count}}操作', '移動ジョイスティック', 'ドラッグして押し続けると歩きます。離すと止まります。矢印キーも使えます。', 'ジョイスティックか矢印キーを押し続けて移動し、離して停止。', '星3つ: {{count}}歩', '星2つ: {{count}}歩', 'チーズ{{collected}}/{{total}}、{{moves}}歩', '{{count}}歩', 'ジョイスティックとスワイプ', 'ジョイスティック', '最短ルート: {{count}}歩。{{states}}状態を探索。'],
    'zh': ['步数', '最佳：{{count}}步', '以前的纪录：{{count}}次操作', '移动摇杆', '拖动并按住摇杆行走，松开即可停止。也可按住方向键。', '按住摇杆或方向键行走，松开即可停止。', '三星：{{count}}步', '二星：{{count}}步', '奶酪{{collected}}/{{total}}，{{moves}}步', '{{count}}步', '摇杆与滑动', '摇杆', '最优路线：{{count}}步，已探索{{states}}个状态。'],
    'hi': ['कदम', 'सर्वश्रेष्ठ: {{count}} कदम', 'पिछला रिकॉर्ड: {{count}} चालें', 'चलने का जॉयस्टिक', 'चलने के लिए खींचकर दबाए रखें। रोकने के लिए छोड़ें। तीर कुंजियाँ भी दबाए रख सकते हैं।', 'चलने के लिए जॉयस्टिक या तीर दबाए रखें; रोकने के लिए छोड़ें।', 'तीन सितारे: {{count}} कदम', 'दो सितारे: {{count}} कदम', '{{total}} में से {{collected}} चीज़, {{moves}} कदम', '{{count}} कदम', 'जॉयस्टिक और स्वाइप', 'जॉयस्टिक', 'सबसे अच्छा रास्ता: {{count}} कदम। {{states}} स्थितियों की जाँच।']
}


def update(directory):
    for language, values in TEXT.items():
        path = directory / (language + '.json')
        data = json.loads(path.read_text())
        data['common'].update({'moves': values[0], 'best': values[1], 'previousBest': values[2]})
        data['game'].update({'joystick': values[3], 'joystickHint': values[4], 'controls': values[5], 'optimal': values[6], 'twoStars': values[7], 'status': values[8]})
        data['victory']['moves'] = values[9]
        data['settings'].update({'both': values[10], 'joystick': values[11]})
        data['editor']['solved'] = values[12]
        if language == 'es':
            data['editor']['scoring'] = 'Las estrellas se calculan cuando el solucionador demuestra el mínimo de pasos.'
            data['help']['undo'] = 'Deshacer restaura el recorrido completo, incluidos los pasos automáticos. Cada casilla recorrida cuenta como un paso; el salto de un portal no añade pasos.'
        if language == 'en':
            data['editor']['scoring'] = 'Star targets are set only after the solver proves the minimum step count.'
            data['help']['undo'] = 'Undo restores the whole movement, including automatic steps. Each tile crossed counts as one step; a portal jump adds no extra steps.'
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    update(Path('src/i18n'))
