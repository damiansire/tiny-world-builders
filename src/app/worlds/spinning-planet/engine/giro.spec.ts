import { crearCamara } from './camara';
import { crearGiro, type Giro } from './giro';

describe('the turn of the planet', () => {
  it('a flight that is cut leaves the zoom where it was', () => {
    const cortes: readonly (readonly [string, number, (g: Giro) => void])[] = [
      ['a tool', 0, (g) => g.parar()],
      ['an arrow', 0, (g) => g.mover(30, 0)],
      ['the wheel', 0.05, (g) => g.rueda(450, 300, 0.05)],
    ];
    for (const [quien, cuanto, cortar] of cortes)
      for (const vuelo of ['the entrance', 'back to the village']) {
        const camara = crearCamara(),
          giro = crearGiro(camara, () => false);
        camara.medir(900, 600, 1);
        giro.empezar();
        if (vuelo === 'back to the village') {
          giro.parar();
          camara.acercar(0);
          giro.aCasa();
        }
        for (let k = 0; k < 20; k++) giro.avanzar(0.016);
        const zoom = camara.zoom();
        expect(zoom).toBeLessThan(camara.zoomInicial() - 0.1);
        cortar(giro);
        for (let k = 0; k < 120; k++) giro.avanzar(0.016);
        expect(camara.zoom(), `${quien}, ${vuelo}`).toBeCloseTo(zoom + cuanto, 3);
      }
  });
});
