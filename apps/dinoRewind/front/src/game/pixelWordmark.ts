import Phaser from "phaser";

const glyphs: Record<string, string[]> = {
  8: ['01110', '11011', '11011', '01110', '11011', '11011', '01110'],
  A: ['01110', '11011', '11011', '11111', '11011', '11011', '11011'],
  B: ['11110', '11011', '11011', '11110', '11011', '11011', '11110'],
  D: ['11110', '11011', '11011', '11011', '11011', '11011', '11110'],
  E: ['11111', '11000', '11000', '11110', '11000', '11000', '11111'],
  F: ['11111', '11000', '11000', '11110', '11000', '11000', '11000'],
  G: ['01111', '11000', '11000', '11011', '11011', '11011', '01110'],
  H: ['11011', '11011', '11011', '11111', '11011', '11011', '11011'],
  I: ['11111', '01110', '01110', '01110', '01110', '01110', '11111'],
  L: ['11000', '11000', '11000', '11000', '11000', '11000', '11111'],
  M: ['11011', '11111', '11111', '11011', '11011', '11011', '11011'],
  O: ['01110', '11011', '11011', '11011', '11011', '11011', '01110'],
  R: ['11110', '11011', '11011', '11110', '11100', '11010', '11011'],
  S: ['01111', '11000', '11000', '01110', '00011', '00011', '11110'],
  T: ['11111', '01110', '01110', '01110', '01110', '01110', '01110'],
  W: ['11011', '11011', '11011', '11011', '11111', '11111', '01010'],
}

const colors = [
  0xffef9c, 0xffd05c, 0xffb441, 0xff9638, 0xf77a3d, 0xe35050, 0xcc315b,
]

export function pixelWordmark(scene: Phaser.Scene, text: string, x: number, y: number, pixelSize: number): Phaser.GameObjects.Container {
  const lines = text.split('\n')
  const container = scene.add.container(x, y)
  const graphic = scene.add.graphics()
  const height = (lines.length * 9 - 2) * pixelSize
  lines.forEach((line, index) => {
    const width = (line.length * 6 - 1) * pixelSize
    const top = index * 9 * pixelSize - height / 2
    for (const shadow of [true, false]) {
      for (let column = 0; column < line.length; column++) {
        const glyph = glyphs[line[column]]
        if (!glyph) continue
        glyph.forEach((row, rowIndex) => {
          graphic.fillStyle(shadow ? 0x3f174e : colors[rowIndex])
          for (let cell = 0; cell < row.length; cell++) {
            if (row[cell] === '0') continue
            const offset = shadow ? pixelSize * 0.7 : 0
            graphic.fillRect(
              column * 6 * pixelSize + cell * pixelSize - width / 2 + offset,
              top + rowIndex * pixelSize + offset,
              pixelSize,
              pixelSize,
            )
          }
        })
      }
    }
  })
  container.add(graphic)
  return container
}
