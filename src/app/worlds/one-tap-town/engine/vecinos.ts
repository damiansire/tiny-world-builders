/* The small ships that live in the houses. One comes from the stars for each roof that the hand makes. */
import { azar, limitar } from '../../../drawings/azar';
import { dibujarVarado } from '../../../drawings/gente';
import { TAU, escalon } from '../../../drawings/pincel';
import { altura, ver } from './mapa';
import type { Mundo } from './mundo';
import type { PiezaVista } from './oleada';
import { celdaEn, celdas, mitad } from './tablero';
import type { Lienzo } from './tipos';

/** More of them would be a crowd. */
const CUANTOS = 9;
/** The first ones that already live there. */
const DE_SIEMPRE = [55, 110, 38];
/** From a house to the one beside it, or a bit more. */
const UN_PASO = 260;
type Sitio = readonly [x: number, y: number, h: number];
interface Vecino {
  /** Which one it is: it looks the same wherever it lives. */
  readonly quien: number;
  casa: number;
  sitio: Sitio;
  /** Where it goes when it is not at home. */
  paseo: Sitio | null;
  vuelo: { readonly t: number; readonly dura: number; readonly de: Sitio } | null;
  espera: number;
  mira: number;
  fuego: number;
  /** The piece where it stands, or -1 when it flies. */
  en: number;
}

export function crearVecinos(mundo: Mundo, vistas: readonly PiezaVista[], quieto: () => boolean) {
  /** In the houses that were already there nobody new comes to live. */
  const antiguas = new Set(celdas.map((c) => c.id).filter((i) => mundo.manos[i]().que === 'casa'));
  let naves: Vecino[] = [],
    habia: readonly number[] | null = null;

  /** Beside the door, at the foot of the house. */
  function porton(i: number): Sitio {
    const { c, d } = vistas[i],
      [x, y] = mitad(c, d.puerta >= 0 ? d.puerta : c.frentes[0]);
    return [
      x + (x - c.x) * 0.25 + 16,
      y + (y - c.y) * 0.25,
      d.volumen ? altura(d.volumen.nivel) : 0,
    ];
  }
  /** The nearest of those houses, if it is a step away. */
  function alLado(casa: number, otras: readonly number[]): number | undefined {
    const lejos = (i: number) =>
      Math.hypot(celdas[i].x - celdas[casa].x, celdas[i].y - celdas[casa].y);
    return otras.filter((i) => lejos(i) < UN_PASO).sort((i, j) => lejos(i) - lejos(j))[0];
  }
  function mudar(t: number): void {
    const hogares = mundo.hogares();
    if (hogares === habia) return;
    const primera = !habia,
      libres = () => hogares.filter((i) => !naves.some((n) => n.casa === i));
    habia = hogares;
    // A roof that loses a piece, or gets one, may have its chimney in another: who lives there stays.
    naves = naves.filter((n) => {
      if (hogares.includes(n.casa)) return true;
      const otra = alLado(n.casa, libres());
      if (otra === undefined) return false;
      n.casa = otra;
      if (!n.paseo) n.vuelo = { t, dura: 1, de: n.sitio };
      return true;
    });
    for (const casa of libres()) {
      const deSiempre = DE_SIEMPRE.includes(casa);
      if (naves.length >= CUANTOS || (antiguas.has(casa) && !deSiempre)) continue;
      const { x, y } = celdas[casa],
        lejos: Sitio = [x + 700, y - 200, 700],
        yaEstaba = quieto() || primera;
      naves.push({
        quien: casa,
        casa,
        sitio: yaEstaba ? porton(casa) : lejos,
        paseo: null,
        vuelo: yaEstaba ? null : { t, dura: 2.2, de: lejos },
        espera: 4 + azar(casa) * 6,
        mira: 0,
        fuego: 0,
        en: -1,
      });
    }
  }
  function volar(n: Vecino, vuelo: NonNullable<Vecino['vuelo']>, a: Sitio, t: number): void {
    const u = limitar((t - vuelo.t) / vuelo.dura, 0, 1),
      s = escalon(0, 1, u),
      en = (k: 0 | 1 | 2) => vuelo.de[k] + (a[k] - vuelo.de[k]) * s;
    n.sitio = [en(0), en(1), en(2) + Math.sin(u * Math.PI) * 120];
    n.mira = limitar((a[0] - vuelo.de[0]) / 200, -1, 1);
    n.fuego = Math.sin(Math.min(1, u * 1.1) * Math.PI);
    if (u < 1) return;
    n.vuelo = null;
    descansar(n);
  }
  function descansar(n: Vecino): void {
    n.espera = 5 + Math.random() * 7;
  }
  /** From home to some path that is near, and back. With no path, it stays. */
  function salir(n: Vecino, t: number): void {
    const [x, y] = n.sitio,
      cerca = vistas.filter(
        ({ c, d }) =>
          d.que === 'camino' && !d.puente && !d.arco && Math.hypot(c.x - x, c.y - y) < 420,
      );
    if (n.paseo) n.paseo = null;
    else if (cerca.length) {
      const { c, d } = cerca[Math.floor(Math.random() * cerca.length)];
      n.paseo = [c.x + 20, c.y - 10, altura(d.nivel)];
    } else {
      descansar(n);
      return;
    }
    n.vuelo = { t, dura: 2, de: n.sitio };
  }

  return {
    mover(dt: number, t: number): void {
      mudar(t);
      for (const n of naves) {
        const a = n.paseo ?? porton(n.casa);
        if (quieto()) n.vuelo = null;
        if (n.vuelo) volar(n, n.vuelo, a, t);
        else {
          n.sitio = a;
          n.fuego = 0;
          n.mira = quieto() ? 0 : Math.sin(t * 0.8 + n.quien) * 0.8;
          // In a still world nobody goes out, not even the one that was in the air when it got still.
          if (!quieto() && (n.espera -= dt) < 0) salir(n, t);
        }
        n.en = n.vuelo ? -1 : (celdaEn(n.sitio[0], n.sitio[1])?.id ?? -1);
      }
    },
    todos: (): readonly Readonly<Vecino>[] => naves,
    vuelan: (): boolean => naves.some((n) => n.vuelo),
    dibujar(ctx: Lienzo, n: Readonly<Vecino>, t: number): void {
      const [x, y, h] = n.sitio;
      if (n.en >= 0) {
        const [sx, sy] = ver(x, y, h);
        ctx.fillStyle = 'rgba(58,50,118,0.26)';
        ctx.beginPath();
        ctx.ellipse(sx + 6, sy, 13, 5.5, 0, 0, TAU);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(...ver(x, y, h));
      ctx.scale(0.74, 0.74);
      dibujarVarado(ctx, n.quien, t, n);
      ctx.restore();
    },
  };
}
export type Vecinos = ReturnType<typeof crearVecinos>;
