/*
 * The air: what the light does on its way to us. Beams, haze and the dark of what is far from the light are all
 * soft, so they are made in small maps of the whole world and stamped big.
 */
import { limitar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import { hash } from '../../floating-islands/engine/suelo';
import type { Lienzo } from '../../floating-islands/engine/tipos';
import { css } from './color';
import type { Mundo } from './mundo';
import { modo, nuevoLienzo, type Talleres } from './talleres';

interface Mapa {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Pixels for each unit of the world. */
  readonly e: number;
}
const RAYOS: Mapa = { x: -2700, y: -2100, w: 5000, h: 3600, e: 1 / 7 },
  // It hardly has detail, and reaches as far as the view can go: its edge must never be seen.
  CERCA: Mapa = { x: -4300, y: -2000, w: 8600, h: 4000, e: 1 / 24 };
/**
 * Each pass adds a copy that is about twice as far as the one before, so these few are worth more than a hundred
 * copies one after the other.
 */
const PASADAS = [1.02, 1.04, 1.082, 1.171, 1.372, 1.882, 3.2];
type Parada = readonly [u: number, color: string];
type Lugar = readonly [x: number, y: number];
/** Fades from the middle of the light, in units of the world. */
function redondo(g: Lienzo, [x, y]: Lugar, r: number, paradas: readonly Parada[]): CanvasGradient {
  const px = (x - RAYOS.x) * RAYOS.e,
    py = (y - RAYOS.y) * RAYOS.e,
    d = g.createRadialGradient(px, py, 0, px, py, r * RAYOS.e);
  for (const [u, color] of paradas) d.addColorStop(u, color);
  return d;
}

export function crearAire(mundo: Mundo, talleres: Talleres) {
  const W = Math.ceil(RAYOS.w * RAYOS.e),
    H = Math.ceil(RAYOS.h * RAYOS.e);
  const tapa = nuevoLienzo(W, H),
    aire = nuevoLienzo(W, H),
    cerca = nuevoLienzo(CERCA.w * CERCA.e, CERCA.h * CERCA.e);

  /** The light around the sun, without what is in front of it, and smeared away from the sun. */
  function rayos(desde: Lugar): HTMLCanvasElement {
    let a = talleres.de('rayos', W, H),
      b = talleres.de('copia', W, H);
    const x = (desde[0] - RAYOS.x) * RAYOS.e,
      y = (desde[1] - RAYOS.y) * RAYOS.e;
    const todo = (g: Lienzo) => g.fillRect(0, 0, W, H);
    a.fillStyle = redondo(a, desde, 520, [
      [0, '#fff'],
      [0.4, 'rgba(255,255,255,.95)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    todo(a);
    // The air is not even: some of the light does not come through, always at the same angles.
    modo(a, 'destination-out');
    a.fillStyle = '#000';
    for (let k = 0; k < 34; k++) {
      const g = (k / 34) * TAU + hash(k, 1, 400) * 0.17,
        n = 0.016 + hash(k, 2, 400) * 0.06;
      a.globalAlpha = 0.35 + hash(k, 3, 400) * 0.6;
      a.beginPath();
      a.moveTo(x, y);
      a.lineTo(x + Math.cos(g - n) * 200, y + Math.sin(g - n) * 200);
      a.lineTo(x + Math.cos(g + n) * 200, y + Math.sin(g + n) * 200);
      a.fill();
    }
    a.globalAlpha = 1;
    a.drawImage(tapa, 0, 0);
    for (const f of PASADAS) {
      b.setTransform(1, 0, 0, 1, 0, 0);
      modo(b, 'copy', 0.5);
      b.drawImage(a.canvas, 0, 0);
      modo(b, 'lighter', 0.5);
      b.setTransform(f, 0, 0, f, x - x * f, y - y * f);
      b.drawImage(a.canvas, 0, 0);
      [a, b] = [b, a];
    }
    a.setTransform(1, 0, 0, 1, 0, 0);
    // Twice as bright and multiplied by itself: the beams stay, and what is between them goes.
    modo(a, 'lighter');
    a.drawImage(a.canvas, 0, 0);
    modo(a, 'destination-in');
    a.drawImage(a.canvas, 0, 0);
    a.fillStyle = redondo(a, desde, 1700, [
      [0, '#000'],
      [0.35, 'rgba(0,0,0,.95)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    todo(a);
    modo(a, 'source-in');
    a.fillStyle = css(mundo.luz().rayo);
    todo(a);
    return a.canvas;
  }

  return {
    /** What stops the light. `dibujar` has its canvas in units of the world. */
    tapar(dibujar: (g: Lienzo) => void): void {
      const g = tapa.getContext('2d')!,
        { x, y, e } = RAYOS;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, W, H);
      g.setTransform(e, 0, 0, e, -x * e, -y * e);
      dibujar(g);
    },
    /** The maps, with the light of now. */
    preparar(): void {
      const l = mundo.luz(),
        { fuerza, desde } = mundo.rayos(),
        foco = mundo.foco(),
        g = aire.getContext('2d')!;
      const echar = (centro: Lugar, r: number, paradas: readonly Parada[]): void => {
        g.fillStyle = redondo(g, centro, r, paradas);
        g.fillRect(0, 0, W, H);
      };
      modo(g, 'source-over');
      g.clearRect(0, 0, W, H);
      if (fuerza > 0.01) {
        const r = rayos(desde);
        g.globalAlpha = Math.min(1, fuerza);
        g.drawImage(r, 0, 0, W, H, 0, 0, W, H);
      }
      modo(g, 'lighter');
      echar(foco, 1500, [
        [0, css(l.bruma, l.brumaA)],
        [0.3, css(l.bruma, l.brumaA * 0.6)],
        [1, css(l.bruma, 0)],
      ]);
      // As much as the sun is seen over the islands: when it goes down behind them, its glare goes too.
      const asoma = mundo.esDeNoche() ? 0 : limitar((-232 - desde[1]) / 50, 0, 1);
      if (asoma) {
        g.globalAlpha = asoma;
        echar(desde, 60, [
          [0, css(l.sol, 0.5)],
          [0.6, css(l.halo, 0.4)],
          [1, css(l.halo, 0)],
        ]);
        echar(desde, 230, [
          [0, css(l.sol, l.haloA)],
          [0.22, css(l.halo, l.haloA * 0.5)],
          [1, css(l.halo, 0)],
        ]);
      }
      // What is far from the light, near us, is in the dark: it is what makes the light look like light.
      const o = cerca.getContext('2d')!;
      o.setTransform(1, 0, 0, 1, 0, 0);
      o.clearRect(0, 0, cerca.width, cerca.height);
      o.setTransform(CERCA.e, 0, 0, CERCA.e, -CERCA.x * CERCA.e, -CERCA.y * CERCA.e);
      const negro = o.createRadialGradient(...foco, 0, ...foco, 1900);
      negro.addColorStop(0.25, css(l.cerca, 0));
      negro.addColorStop(0.62, css(l.cerca, l.cercaA * 0.72));
      negro.addColorStop(1, css(l.cerca, l.cercaA));
      o.fillStyle = negro;
      o.fillRect(CERCA.x, CERCA.y, CERCA.w, CERCA.h);
    },
    /** Over everything that is lit, and under what shines on its own. */
    echar(ctx: Lienzo): void {
      if (mundo.luz().cercaA > 0.01)
        ctx.drawImage(cerca, CERCA.x, CERCA.y, cerca.width / CERCA.e, cerca.height / CERCA.e);
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(aire, RAYOS.x, RAYOS.y, W / RAYOS.e, H / RAYOS.e);
      ctx.globalCompositeOperation = 'source-over';
    },
    destruir(): void {
      for (const c of [tapa, aire, cerca]) c.width = c.height = 0;
    },
  };
}
