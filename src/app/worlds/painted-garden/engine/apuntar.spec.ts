import { cosaEn } from './apuntar';
import { crearCosas } from './cosas';
import { DIBUJO_DE_OBRA } from './dibujos/obras';
import { estampar } from './lienzo';
import { crearMundo } from './mundo';

describe('what is under the hand', () => {
  it('is a building only where its picture is', () => {
    const cosas = crearCosas(crearMundo())().filter((o) => o.tipo === 'obra');
    for (const o of cosas) {
      const { caja, dibujar } = DIBUJO_DE_OBRA[o.obra.id],
        { ctx, tela, x, y } = estampar(caja, 1, dibujar),
        { data } = ctx.getImageData(0, 0, tela.width, tela.height);
      let iguales = 0,
        todos = 0;
      for (let j = 2; j < tela.height; j += 5)
        for (let i = 2; i < tela.width; i += 5) {
          const pintado = data[(j * tela.width + i) * 4 + 3] > 128;
          todos++;
          if (pintado === !!cosaEn([o], { x: o.x + x + i, sy: o.sy + y + j })) iguales++;
        }
      expect(iguales / todos).toBeGreaterThan(0.95);
    }
  });
});
