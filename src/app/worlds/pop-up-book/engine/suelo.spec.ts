import { crearMundo } from './mundo';
import { crearTallerDePapel } from './papel';
import { crearRecortes } from './recortes';
import { pasosDelSuelo, type HojaPintada } from './suelo';
import type { Escrito, Trazo } from './tipos';

describe('the sheets of the ground', () => {
  it('are painted again when the stones of a door reach them, and when they go', () => {
    const papel = crearTallerDePapel(),
      recortes = crearRecortes(papel),
      hill: Trazo = { sube: 1, r: 92, puntos: [[230, 500]] },
      empty: Escrito = {
        terreno: [hill, hill, hill, hill],
        camino: [{ puntos: [215, 245, 275, 305].map((x) => [x, 500] as const) }],
        casas: [],
        semillas: [],
      },
      house: Escrito = {
        ...empty,
        casas: [{ id: 1, x: 30, z: 480, ancho: 100, estilo: 'gema', pisos: 1 }],
      },
      paint = (e: Escrito, before: readonly HojaPintada[] = []) =>
        pasosDelSuelo(crearMundo(e).papel(), 0.5, before, papel, recortes).map(
          (s) => s.lista ?? s.pintar(),
        ),
      pixels = ({ img }: HojaPintada) =>
        img.getContext('2d')!.getImageData(0, 0, img.width, img.height).data;
    papel.aEscala(0.5);
    const without = paint(empty);
    for (const [now, before] of [
      [house, without],
      [empty, paint(house)],
    ] as const) {
      const fresh = paint(now),
        kept = paint(now, before);
      expect(kept.some((s) => before.includes(s))).toBe(true);
      kept.forEach((s, k) => {
        const [a, b] = [pixels(s), pixels(fresh[k])];
        let other = 0;
        for (let n = 0; n < a.length; n++) if (Math.abs(a[n] - b[n]) > 24) other++;
        expect(other, `sheet ${s.nivel}`).toBe(0);
      });
    }
  });

  it('have room for the grass of their far edge', () => {
    const papel = crearTallerDePapel();
    papel.aEscala(0.5);
    for (const s of pasosDelSuelo(crearMundo().papel(), 0.5, [], papel, crearRecortes(papel))) {
      const { img, nivel } = s.lista ?? s.pintar(),
        { data } = img.getContext('2d')!.getImageData(0, 0, img.width, 1);
      expect(Math.max(...data.filter((_, n) => n % 4 === 3)), `sheet ${nivel}`).toBe(0);
    }
  });
});
