import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'src' / 'i18n'
TEXT = {
    'es': {
        'jump': 'Saltar una casilla (B o espacio)', 'label': 'Saltar', 'step': 'Avanzar solo un paso por gesto',
        'help': 'Apunta con el joystick y pulsa B o espacio para saltar una casilla. No puedes saltar paredes, cajas ni puertas. Solo se activa en ciertos niveles. No hay deshacer: reinicia desde configuración.',
        'controls': 'Joystick izquierdo para moverte. En niveles con salto, apunta y pulsa B a la derecha.',
        'credits': 'Creado con React, TypeScript y Capacitor. Tipografía Ubuntu de Canonical bajo Ubuntu Font Licence. Material Icons de Google bajo Apache 2.0.',
        'challenge': 'Ruta',
        'descriptions': ['Recoge los tres quesos entre ramificaciones y calcula el regreso.', 'Busca las llaves antes de elegir qué pasillos abrir.', 'Activa la salida y planea el orden de las llaves y los quesos.', 'El suelo agrietado se rompe al salir. Decide qué recoger antes de cruzar.', 'Combina hielo, llaves y mecanismos sin perder la ruta de regreso.', 'Empuja la caja sobre la placa para mantener abierta la salida. No puedes tirar de ella.', 'Coordina caja, placa, interruptor, portales y patrulla. Cada decisión cuenta.'],
        'jumpHint': ' Apunta y pulsa B para cruzar un hueco de una casilla.',
        'fall': 'El aterrizaje necesita suelo firme o un puente activo.',
    },
    'en': {
        'jump': 'Jump over one tile (B or Space)', 'label': 'Jump', 'step': 'Move one step per gesture',
        'help': 'Aim with the joystick, then press B or Space to jump over one tile. Walls, boxes and doors cannot be jumped. Available on selected levels. There is no undo: restart from settings.',
        'controls': 'Move with the left joystick. On jump levels, aim and press B on the right.',
        'credits': 'Built with React, TypeScript and Capacitor. Ubuntu font by Canonical under the Ubuntu Font Licence. Material Icons by Google under Apache 2.0.',
        'challenge': 'Route',
        'descriptions': ['Collect three cheeses across branching paths and plan your return.', 'Find the keys before choosing which passages to open.', 'Activate the exit and plan the order of keys and cheeses.', 'Cracked ground breaks when you leave. Choose what to collect before crossing.', 'Combine ice, keys and mechanisms while keeping a return route.', 'Push the box onto the plate to hold the exit open. You cannot pull it.', 'Coordinate box, plate, switch, portals and patrol. Every decision counts.'],
        'jumpHint': ' Aim and press B to cross a one-tile gap.',
        'fall': 'Land on solid ground or an active bridge.',
    },
    'pt': {
        'jump': 'Saltar uma casa (B ou espaço)', 'label': 'Saltar', 'step': 'Avançar só um passo por gesto',
        'help': 'Aponte com o joystick e pressione B ou espaço para saltar uma casa. Não pode saltar paredes, caixas ou portas. Disponível em certos níveis. Sem desfazer: reinicie nas configurações.',
        'controls': 'Mova com o joystick esquerdo. Nos níveis com salto, aponte e pressione B à direita.',
        'credits': 'Criado com React, TypeScript e Capacitor. Fonte Ubuntu da Canonical sob Ubuntu Font Licence. Material Icons do Google sob Apache 2.0.',
        'challenge': 'Rota',
        'descriptions': ['Recolha três queijos em caminhos ramificados e planeje a volta.', 'Encontre as chaves antes de escolher quais passagens abrir.', 'Ative a saída e planeje a ordem das chaves e dos queijos.', 'O piso rachado quebra ao sair. Decida o que recolher antes de cruzar.', 'Combine gelo, chaves e mecanismos sem perder o caminho de volta.', 'Empurre a caixa sobre a placa para manter a saída aberta. Não pode puxá-la.', 'Coordene caixa, placa, interruptor, portais e patrulha. Cada decisão conta.'],
        'jumpHint': ' Aponte e pressione B para cruzar um vão de uma casa.',
        'fall': 'Pouse em chão firme ou em uma ponte ativa.',
    },
    'de': {
        'jump': 'Ein Feld überspringen (B oder Leertaste)', 'label': 'Sprung', 'step': 'Ein Schritt pro Geste',
        'help': 'Mit dem Joystick zielen und B oder die Leertaste drücken, um ein Feld zu überspringen. Mauern, Kisten und Türen sind zu hoch. Nur in bestimmten Leveln. Kein Rückgängigmachen: Neustart in den Einstellungen.',
        'controls': 'Links mit dem Joystick bewegen. In Sprungleveln zielen und rechts B drücken.',
        'credits': 'Erstellt mit React, TypeScript und Capacitor. Ubuntu von Canonical unter Ubuntu Font Licence. Material Icons von Google unter Apache 2.0.',
        'challenge': 'Route',
        'descriptions': ['Sammle drei Käse auf verzweigten Wegen und plane den Rückweg.', 'Finde die Schlüssel, bevor du Durchgänge öffnest.', 'Aktiviere den Ausgang und plane die Reihenfolge von Schlüsseln und Käse.', 'Rissiger Boden bricht beim Verlassen. Sammle vor dem Überqueren alles Nötige.', 'Verbinde Eis, Schlüssel und Mechanismen und halte einen Rückweg frei.', 'Schiebe die Kiste auf die Platte, um den Ausgang offen zu halten. Ziehen geht nicht.', 'Koordiniere Kiste, Platte, Schalter, Portale und Patrouille. Jede Entscheidung zählt.'],
        'jumpHint': ' Ziele und drücke B, um eine ein Feld breite Lücke zu überspringen.',
        'fall': 'Lande auf festem Boden oder einer aktiven Brücke.',
    },
    'ja': {
        'jump': '1マス飛び越える（Bまたはスペース）', 'label': 'ジャンプ', 'step': '1回の操作で1歩だけ進む',
        'help': 'ジョイスティックで方向を決め、Bかスペースで1マス飛び越えます。壁・箱・扉は越えられません。一部のステージで使えます。手を戻すことはできません。設定からやり直してください。',
        'controls': '左のジョイスティックで移動。ジャンプ可能なステージでは方向を決めて右のBを押します。',
        'credits': 'React、TypeScript、Capacitorで制作。CanonicalのUbuntuフォント（Ubuntu Font Licence）とGoogleのMaterial Icons（Apache 2.0）を使用。',
        'challenge': 'ルート',
        'descriptions': ['枝分かれした道で3つのチーズを集め、帰り道を考えよう。', '通路を開く前に鍵を探そう。', '出口を作動させ、鍵とチーズを取る順番を考えよう。', 'ひび割れた床は離れると崩れます。渡る前に集める物を決めよう。', '氷、鍵、仕掛けを組み合わせて帰り道を確保しよう。', '箱をプレートに押して出口を開けておこう。箱は引けません。', '箱、プレート、スイッチ、ポータル、見回りを考慮しよう。すべての判断が重要です。'],
        'jumpHint': ' 方向を決めてBを押し、1マスの穴を越えよう。',
        'fall': '着地には固い床か作動中の橋が必要です。',
    },
    'zh': {
        'jump': '跳过一格（B或空格）', 'label': '跳跃', 'step': '每次操作只走一步',
        'help': '用摇杆选择方向，再按B或空格跳过一格。不能跳过墙、箱子或门。仅部分关卡可用。不能撤销：请从设置重新开始。',
        'controls': '左侧摇杆移动。可跳跃的关卡中，选好方向后按右侧B。',
        'credits': '使用React、TypeScript和Capacitor构建。Ubuntu字体由Canonical提供，采用Ubuntu Font Licence；Google Material Icons采用Apache 2.0。',
        'challenge': '路线',
        'descriptions': ['沿岔路收集三块奶酪，并规划回程。', '先找到钥匙，再选择打开哪些通道。', '启动出口，并安排钥匙和奶酪的收集顺序。', '离开后，裂纹地板会坍塌。过桥前先决定要收集什么。', '结合冰面、钥匙和机关，同时保留回程路线。', '把箱子推到压板上以保持出口开启。箱子不能拉回。', '协调箱子、压板、开关、传送门和巡逻。每个决定都很重要。'],
        'jumpHint': ' 选好方向按B，跳过一格宽的缺口。',
        'fall': '请落在坚实地面或已启用的桥上。',
    },
    'hi': {
        'jump': 'एक खाना पार कूदें (B या स्पेस)', 'label': 'कूदें', 'step': 'हर इशारे पर केवल एक कदम',
        'help': 'जॉयस्टिक से दिशा चुनें और B या स्पेस दबाकर एक खाना पार कूदें। दीवार, बक्से और दरवाज़े पार नहीं कर सकते। कुछ स्तरों में उपलब्ध। चाल वापस नहीं होगी: सेटिंग से फिर शुरू करें।',
        'controls': 'बाएँ जॉयस्टिक से चलें। कूद वाले स्तरों में दिशा चुनकर दाएँ B दबाएँ।',
        'credits': 'React, TypeScript और Capacitor से निर्मित। Canonical का Ubuntu फ़ॉन्ट Ubuntu Font Licence के अंतर्गत। Google के Material Icons Apache 2.0 के अंतर्गत।',
        'challenge': 'मार्ग',
        'descriptions': ['शाखाओं वाले रास्तों से तीन चीज़ लें और वापसी की योजना बनाएँ।', 'रास्ते खोलने से पहले चाबियाँ खोजें।', 'निकास चालू करें और चाबियों व चीज़ का क्रम तय करें।', 'छोड़ने पर दरार वाला फ़र्श टूटता है। पार करने से पहले तय करें कि क्या लेना है।', 'बर्फ़, चाबियों और यंत्रों का उपयोग करें और वापसी का रास्ता बचाएँ।', 'निकास खुला रखने के लिए बक्से को प्लेट पर धकेलें। उसे खींच नहीं सकते।', 'बक्से, प्लेट, स्विच, पोर्टल और गश्त का तालमेल बनाएँ। हर निर्णय मायने रखता है।'],
        'jumpHint': ' दिशा चुनकर B दबाएँ और एक खाने का गड्ढा पार करें।',
        'fall': 'ठोस ज़मीन या सक्रिय पुल पर उतरें।',
    },
}

TITLES = {
    'es': ['Dos cajas, una salida', 'Reserva el pasillo', 'El orden importa', 'Sin espacio de sobra', 'Último empujón', 'La tercera compuerta', 'Interruptor pendiente', 'Un salto al final', 'No cierres el regreso', 'Cruce de almacén', 'Piso comprometido', 'Ajuste sin retorno', 'Paso quebradizo', 'Cajas antes del salto', 'El corredor cerrado', 'Inercia de queso', 'Empuje sobre hielo', 'La curva resbaladiza', 'Frena a tiempo', 'Reserva de invierno', 'El gato y las cajas', 'Patrulla en el pasillo', 'Un hueco de margen', 'Cruce vigilado', 'Almacén sin tregua', 'Portales de despensa', 'Rodeo imposible', 'Dos lados del queso', 'El último encierro', 'La ratonera maestra'],
    'en': ['Two crates, one exit', 'Keep the passage clear', 'Order matters', 'No room to spare', 'The final push', 'The third gate', 'One switch remaining', 'A final leap', 'Keep a way back', 'Warehouse crossing', 'Committed ground', 'No return adjustment', 'Brittle passage', 'Crates before the leap', 'The sealed corridor', 'Cheese momentum', 'Pushing on ice', 'The slippery turn', 'Brake in time', 'Winter reserve', 'The cat and the crates', 'Corridor patrol', 'One gap to spare', 'Guarded crossing', 'Relentless warehouse', 'Pantry portals', 'The impossible detour', 'Both sides of the cheese', 'The last lock-in', 'The master mousetrap'],
}

PUZZLE_HINTS = {
    'es': ['Las cajas se empujan, no se jalan. Recoge el queso antes de cubrir ambas placas.', 'Además de colocar las dos cajas, deja encendido el interruptor de la salida.', 'El suelo frágil rompe una ruta de apoyo. Decide antes de empujar.', 'El hielo cambia dónde puedes detenerte para empujar. Conserva espacio para rodear cada caja.', 'La patrulla avanza con cada acción. Coloca las cajas sin perder el acceso ni el ritmo.', 'Los portales cambian tu posición, no la de las cajas. Planea desde qué lado vas a empujar.'],
    'en': ['Crates can only be pushed. Collect the cheese before parking them on both plates.', 'Park both crates and leave the exit switch on.', 'Fragile ground removes a support route. Decide before pushing.', 'Ice changes where you can stop to push. Keep room to walk around each crate.', 'The patrol advances with every action. Preserve access while positioning the crates.', 'Portals move you, not the crates. Plan which side you must push from.'],
    'pt': ['As caixas só podem ser empurradas. Recolha o queijo antes de cobrir as duas placas.', 'Posicione as duas caixas e deixe o interruptor da saída ligado.', 'O piso frágil elimina uma rota de apoio. Decida antes de empurrar.', 'O gelo altera onde pode parar para empurrar. Preserve espaço ao redor das caixas.', 'A patrulha avança a cada ação. Posicione as caixas mantendo o acesso.', 'Portais movem você, não as caixas. Planeje de que lado empurrar.'],
    'de': ['Kisten lassen sich nur schieben. Sammle den Käse, bevor du beide Platten belegst.', 'Stelle beide Kisten ab und lasse den Ausgangsschalter eingeschaltet.', 'Brüchiger Boden versperrt einen Zugang. Plane vor dem Schieben.', 'Auf Eis kannst du nicht überall anhalten. Halte Platz zum Umrunden der Kisten frei.', 'Die Patrouille bewegt sich bei jeder Aktion. Halte beim Schieben die Zugänge frei.', 'Portale bewegen dich, nicht die Kisten. Plane, von welcher Seite du schiebst.'],
    'ja': ['箱は押すだけで引けません。両方のプレートに箱を置く前にチーズを集めよう。', '両方の箱を配置し、出口のスイッチを入れたままにしよう。', '崩れる床で回り道が消えます。押す前に考えよう。', '氷では押す位置で止まれないことがあります。箱を回り込む空間を残そう。', '行動ごとに猫が動きます。箱への通路を確保しよう。', 'ポータルで移動するのはネズミだけです。箱を押す側を考えよう。'],
    'zh': ['箱子只能推，不能拉。先收集奶酪，再用箱子压住两个压板。', '放好两个箱子，并保持出口开关开启。', '易碎地板会切断绕行路线。推箱前先想好。', '冰面会改变停下的位置。给每个箱子留出绕行空间。', '每次行动巡逻都会前进。放置箱子时保持通道畅通。', '传送门只移动你，不移动箱子。提前规划从哪一侧推动。'],
    'hi': ['बक्से केवल धकेले जा सकते हैं। दोनों प्लेट ढकने से पहले चीज़ इकट्ठा करें।', 'दोनों बक्से रखें और निकास का स्विच चालू छोड़ें।', 'कमज़ोर फ़र्श सहायक रास्ता बंद कर देता है। धकेलने से पहले सोचें।', 'बर्फ़ पर रुकने की जगह बदलती है। बक्सों के चारों ओर जाने की जगह बचाएँ।', 'हर कार्रवाई पर गश्त आगे बढ़ती है। बक्से रखते समय रास्ता खुला रखें।', 'पोर्टल आपको ले जाते हैं, बक्सों को नहीं। किस ओर से धकेलना है, पहले सोचें।'],
}

PULL_TEXT = {
    'es': ['Jalar caja (X o Mayús)', 'Jalar', 'Esta misión no permite jalar cajas.', 'Esta misión no permite saltar.', 'Mantén A y mueve el joystick hacia atrás para jalar. Toca A para jalar la caja que tienes delante. Usa X o Mayús en teclado. Necesitas espacio libre para retroceder y suelo firme donde quede la caja.', 'Joystick para moverte. A para jalar y B para saltar. Los botones atenuados no están habilitados en esta misión.', 'Empuja o jala con A. Recoge el queso antes de cubrir ambas placas.'],
    'en': ['Pull crate (X or Shift)', 'Pull', 'Pulling is unavailable in this mission.', 'Jumping is unavailable in this mission.', 'Hold A and move the joystick backward to pull. Tap A to pull the crate in front of you. Use X or Shift on a keyboard. You need room to step back and firm ground for the crate.', 'Move with the joystick. A pulls and B jumps. Dimmed buttons are unavailable in this mission.', 'Push or pull with A. Collect the cheese before covering both plates.'],
    'pt': ['Puxar caixa (X ou Shift)', 'Puxar', 'Não é possível puxar nesta missão.', 'Não é possível saltar nesta missão.', 'Segure A e mova o joystick para trás para puxar. Toque A para puxar a caixa à sua frente. No teclado, use X ou Shift. Precisa de espaço para recuar e chão firme para a caixa.', 'Mova com o joystick. A puxa e B salta. Botões apagados não estão disponíveis nesta missão.', 'Empurre ou puxe com A. Recolha o queijo antes de cobrir as duas placas.'],
    'de': ['Kiste ziehen (X oder Umschalt)', 'Ziehen', 'Ziehen ist in dieser Mission nicht verfügbar.', 'Springen ist in dieser Mission nicht verfügbar.', 'Halte A und bewege den Joystick rückwärts zum Ziehen. Tippe A, um die Kiste vor dir zu ziehen. Nutze X oder Umschalt auf der Tastatur. Du brauchst Platz hinter dir und festen Boden für die Kiste.', 'Mit dem Joystick bewegen. A zieht und B springt. Gedimmte Tasten sind in dieser Mission nicht verfügbar.', 'Schiebe oder ziehe mit A. Sammle den Käse, bevor du beide Platten belegst.'],
    'ja': ['箱を引く（XまたはShift）', '引く', 'このミッションでは箱を引けません。', 'このミッションではジャンプできません。', 'Aを押しながらジョイスティックを後ろへ動かすと箱を引けます。Aをタップすると前の箱を引きます。キーボードはXかShift。後ろの空間と箱を置く固い床が必要です。', 'ジョイスティックで移動、Aで引く、Bでジャンプ。暗いボタンはこのミッションでは使えません。', 'Aで箱を引けます。両方のプレートを箱で覆う前にチーズを集めよう。'],
    'zh': ['拉箱子（X或Shift）', '拉动', '本任务不能拉箱子。', '本任务不能跳跃。', '按住A并向后移动摇杆来拉箱子。点按A拉动面前的箱子。键盘使用X或Shift。后方需要空位，箱子下方需要坚实地面。', '摇杆移动，A拉箱子，B跳跃。变暗的按钮在本任务不可用。', '可以推箱子或按A拉箱子。盖住两个压板前先收集奶酪。'],
    'hi': ['बक्सा खींचें (X या Shift)', 'खींचें', 'इस मिशन में बक्सा खींचना उपलब्ध नहीं है।', 'इस मिशन में कूदना उपलब्ध नहीं है।', 'A दबाकर जॉयस्टिक पीछे करें और बक्सा खींचें। सामने का बक्सा खींचने के लिए A टैप करें। कीबोर्ड पर X या Shift दबाएँ। पीछे जगह और बक्से के लिए मज़बूत फ़र्श चाहिए।', 'जॉयस्टिक से चलें। A से खींचें और B से कूदें। धुँधले बटन इस मिशन में उपलब्ध नहीं हैं।', 'A से बक्सा खींच सकते हैं। दोनों प्लेट ढकने से पहले चीज़ लें।'],
}

for language, text in TEXT.items():
    path = ROOT / f'{language}.json'
    data = json.loads(path.read_text())
    data['game'].pop('undo', None)
    data['help'].pop('undo', None)
    data['game'].update(jump=text['jump'], jumpButton='B', jumpLabel=text['label'], controls=text['controls'], joystickHint=text['controls'])
    pull = PULL_TEXT[language]
    data['game'].update(pull=pull[0], pullButton='A', pullLabel=pull[1], pullUnavailable=pull[2], jumpUnavailable=pull[3], controls=pull[5], joystickHint=pull[5])
    data['help']['box'] = pull[4]
    data['settings']['singleStep'] = text['step']
    data['help']['jump'] = text['help']
    data['credits']['tools'] = text['credits']
    data['defeat']['fall'] = text['fall']
    for number in range(1, 31):
        tier = (number - 1) // 5
        description = PULL_TEXT[language][6] if tier == 0 else PUZZLE_HINTS[language][tier]
        if number >= 8 and number % 3 != 0:
            description += text['jumpHint']
        data['levels'][str(number)] = {'name': TITLES[language][number - 1] if language in TITLES else f"{text['challenge']} {number:02}", 'description': description}
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
