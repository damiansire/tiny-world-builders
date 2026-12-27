import { crearCamara } from './camara';
import { medidas } from './casas';
import { PISOS } from './herramientas/casa';
import { crearHierba } from './hierba';
import { enCelda } from './lugares';
import { LUZ, crearTonos } from './luz';
import { CELDAS, R, celda, cercaDe, vecinas } from './malla';
import { crearMundo, type Mundo } from './mundo';
import { crearPaisaje } from './paisaje';
import { PASTO } from './pasto';
import { ALTURA } from './relieve';
import { crearSuelo } from './suelo';
import { crearTapar } from './tapar';
import { crearTrazo } from './trazo';
import { cruz, dot, ejeAngulo, norma } from './vector';

/** Far from what was already built. */
const LEJOS = enCelda(-1000, 0);
const conCerro = (radio: number) => {
  const tierra = new Int8Array(CELDAS);
  if (radio) for (const c of cercaDe(LEJOS, radio)) tierra[c] = 3;
  return crearMundo({ tierra, camino: new Set(), casas: [], semillas: new Set() });
};

function preparar(mundo: Mundo) {
  const camara = crearCamara(),
    ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!,
    suelo = crearSuelo(mundo, crearPaisaje(mundo), camara, crearTrazo(camara), crearTonos());
  ctx.canvas.width = 900;
  ctx.canvas.height = 600;
  camara.medir(900, 600, 1);
  return { camara, ctx, suelo };
}

describe('the ground of the planet', () => {
  it('the tallest house behind a hill is in the night up to its roof', () => {
    const { camara, ctx, suelo } = preparar(conCerro(0)),
      { cam } = camara,
      altos = (['gema', 'hongo', 'taller'] as const).map((estilo) => {
        const { alto, techo } = medidas({ estilo, ancho: 118, pisos: PISOS });
        return alto + techo;
      });
    suelo.pintar(ctx, {
      sombras: () => undefined,
      tapado(en) {
        en.fillStyle = '#fff';
        en.fillRect(0, 0, 900, 600);
      },
    });
    const [x, y] = norma([-LUZ[0], -LUZ[1], 0]),
      luz = (r: number) =>
        ctx.getImageData(cam.cx + x * r * cam.E, cam.cy - y * r * cam.E, 1, 1).data[0];
    expect(luz(R * 1.1)).toBeLessThan(150);
    // Behind the highest hill, the highest ground is the step under it.
    expect(luz(R + ALTURA[2] + Math.max(...altos))).toBe(luz(R * 1.1));
  });
  it('a hill that peeps over the rim is dark on the side of the night', () => {
    const { camara, ctx, suelo } = preparar(conCerro(140));
    /** The snow of its top, with the hill just past the rim, that way. */
    const nieve = (x: number, y: number): number => {
      const aca = norma([x, y, -0.2]);
      camara.poner(ejeAngulo(norma(cruz(celda[LEJOS], aca)), Math.acos(dot(celda[LEJOS], aca))));
      ctx.clearRect(0, 0, 900, 600);
      suelo.deAtras(ctx);
      const [px, py] = camara.en(celda[LEJOS], 112),
        [r, g, , a] = ctx.getImageData(Math.round(px), Math.round(py), 1, 1).data;
      expect(a).toBe(255);
      return (r + g) / 2;
    };
    expect(nieve(-0.7, 0.7)).toBeGreaterThan(240);
    expect(nieve(0.7, -0.7)).toBeLessThan(150);
    // The bands go one after another, as on the ground: these are degrees from the light, one in each.
    const luces = [60, 73, 85, 98, 115].map((grados) => {
      const a = Math.atan2(LUZ[1], LUZ[0]) - (grados * Math.PI) / 180;
      return nieve(Math.cos(a), Math.sin(a));
    });
    expect(luces).toEqual([...luces].sort((a, b) => b - a));
    expect(new Set(luces).size).toBe(5);
  });
  it('a square keeps its paving until all of it is past the rim', () => {
    const n = celda[LEJOS],
      mundo = crearMundo({
        tierra: new Int8Array(CELDAS),
        camino: new Set([LEJOS, ...vecinas[LEJOS]]),
        casas: [],
        semillas: new Set(),
      }),
      { camara, ctx, suelo } = preparar(mundo),
      /** How many lines of paving there are, with its middle that near. */
      losas = (z: number): number => {
        const aca = [Math.sqrt(1 - z * z), 0, z] as const;
        camara.poner(ejeAngulo(norma(cruz(n, aca)), Math.acos(dot(n, aca))));
        let hay = 0;
        const linea = vi.spyOn(ctx, 'stroke').mockImplementation(() => {
          if (ctx.strokeStyle === '#d3b483') hay++;
        });
        suelo.pintar(ctx, { sombras: () => undefined, tapado: () => undefined });
        linea.mockRestore();
        return hay;
      };
    expect(mundo.plazas()).toHaveLength(1);
    expect([0.01, -0.01, -0.08, -0.3].map(losas)).toEqual([1, 1, 1, 0]);
  });
  it('from far away, no cell loses the grass that is always there', () => {
    const mundo = conCerro(0),
      camara = crearCamara(),
      { cerca, cam } = camara;
    camara.medir(900, 600, 1);
    camara.poner(ejeAngulo([0, 1, 0], 0.4));
    expect(cam.E / cam.dpr).toBeLessThan(0.72);
    const { repartir, pintar } = crearHierba(
      mundo,
      camara,
      crearTapar(mundo, camara),
      crearTonos(),
    );
    let van = 0,
      hojas = 0;
    const nada = (): void => undefined,
      ctx = {
        beginPath: () => (van = 0),
        moveTo: () => van++,
        lineTo: nada,
        stroke: nada,
        // Only the leaves are filled, and each blade has three.
        fill: () => (hojas += van),
      };
    repartir(0, false);
    for (let capa = 0; capa < 16; capa++) pintar(ctx as never, capa);
    const pelado = mundo.pelado(),
      siempre = PASTO.flatMap((l, c) => (cerca(celda[c]) < -0.2 || pelado.has(c) ? [] : l)).filter(
        ({ n, tanda, flor }) => !tanda && !flor && cerca(n) >= -0.16,
      );
    expect(siempre.length).toBeGreaterThan(500);
    expect(hojas).toBe(siempre.length * 3);
  });
});
