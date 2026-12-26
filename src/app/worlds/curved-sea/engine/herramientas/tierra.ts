/*
 * The ground is pulled with the hand: up it comes out of the water, down it sinks. It follows with a little delay
 * and goes too far when it stops, because it is heavy and wet.
 */
import { limitar } from '../../../../drawings/azar';
import { TAU } from '../../../../drawings/pincel';
import { TEXTS } from '../../texts';
import { mapa, type V3 } from '../esfera';
import { esDeObra } from '../inicio';
import { ALTURA, ES_ARENA, ES_PASTO, altoEn, nivelDe } from '../suelo';
import type { Empuje } from '../tipos';
import { marcar, type Herramienta, type Punta, type Taller } from './herramienta';

const T = TEXTS.land;
/** It goes from the bottom of the sea to a peak with snow. */
const HONDO = 0.02,
  CIMA = 4.5;
/** Less than this is not a change. */
const NADA = 0.12;
/** After the hand goes up, the ground settles for this long, in seconds. */
const ASIENTA = 0.9;
/** The whole island is worked out again this often, at most. */
const CADA = 0.03;
/** The hand has to move this much, in pixels of the page: less is a tap. */
const TOQUE = 7;

/** Where the ground is pulled, how high it was, and how high it will be. */
interface Tira {
  readonly p: V3;
  readonly f0: number;
  readonly meta: number;
}
interface Tiron extends Tira {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly base: readonly Empuje[];
  /** How high it is now. */
  va: number;
  vel: number;
  meta: number;
  tira: boolean;
  /** What was written last, and when. */
  escrito: number;
  cuando: number;
  salpica: number;
}

export function crearTierra({ mundo, vista, numero, sacudir }: Taller): Herramienta {
  const { tiempos, motas, camara, quieto } = vista,
    { cam } = camara;
  let g: Tiron | null = null,
    suelta: { readonly g: Tiron; readonly hasta: number } | null = null;

  /** How much the hand has to move for one level more. */
  const nivel = () => Math.min(cam.H, cam.W * 1.3) * 0.12;
  function medida({ f0, meta }: Tira, va: number): Pick<Empuje, 'r' | 'alto' | 'baja'> {
    const baja = meta < f0 - 0.02 || (va < f0 && meta <= f0),
      alto = Math.max(HONDO, va),
      r = baja
        ? 92 + (f0 - alto) * 26
        : (f0 < ES_ARENA ? 108 : 84) + Math.max(0, alto - Math.max(0, f0 - 0.6)) * 30;
    return { r, alto, baja };
  }
  const empuje = (t: Tiron, va: number): Empuje => ({ id: t.id, p: t.p, ...medida(t, va) });
  /** It would move the ground of what cannot be moved. */
  const estorba = (t: Tira): boolean => esDeObra(t.p, medida(t, t.meta).r * 0.62);
  function escribir(t: Tiron, va: number): void {
    t.escrito = va;
    t.cuando = tiempos.ahora();
    mundo.tierra.set([...t.base, empuje(t, va)]);
  }
  function salpicar(t: Tiron): void {
    const ahora = tiempos.ahora();
    if (ahora - t.salpica < 0.05) return;
    t.salpica = ahora;
    const { r } = empuje(t, t.va),
      a = Math.random() * TAU,
      q = mapa(t.p, [0.2, 1, 0.1]).p(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58);
    motas.gotas(q, 3, 10, 24);
    if (Math.random() < 0.4)
      motas.anillo({ p: t.p, r: r * 0.72, crece: 90, dura: 1.5, fuerte: true });
  }
  /** A spring between the ground and the hand. It is looser when the hand is gone. */
  function tirar(t: Tiron, dt: number, libre: boolean): void {
    const pasos = 3,
      h = dt / pasos,
      // It goes back to where it was while the label says that it cannot be.
      meta = estorba(t) ? t.f0 : t.meta;
    if (quieto()) t.va = meta;
    else
      for (let i = 0; i < pasos; i++) {
        t.vel += ((meta - t.va) * (libre ? 190 : 150) - t.vel * (libre ? 13 : 19)) * h;
        t.va += t.vel * h;
      }
    if (Math.abs(t.va - t.escrito) < 0.004) return;
    if (!libre && tiempos.ahora() - t.cuando < CADA) return;
    if (Math.abs(t.va - t.escrito) > 0.012) salpicar(t);
    escribir(t, t.va);
  }
  function asentar(): void {
    if (suelta) escribir(suelta.g, suelta.g.meta);
    suelta = null;
  }
  function mover(t: Tiron, { x, y }: Punta): void {
    if (Math.hypot(x - t.x, y - t.y) > TOQUE * cam.dpr) t.tira = true;
    if (!t.tira) return;
    // The open sea has no bottom to push: there, down is nothing.
    t.meta = limitar(t.f0 + ((t.y - y) / nivel()) * 1.15, Math.min(HONDO, t.f0), CIMA);
    // The first bit of an island is already a meadow: a beach alone would not be seen.
    if (t.meta > t.f0)
      t.meta = Math.max(t.meta, Math.min(CIMA, t.f0 < 0.4 ? ES_PASTO + 0.04 : t.f0 + 0.1));
  }
  /** One level more than what there is. */
  const unoMas = (f: number) => (f < ES_ARENA ? 1 : f < 1.5 ? 2.05 : f < 2.5 ? 3.05 : 4.05);
  /** One more level would not be a change. */
  const enLaCima = (f: number) => unoMas(f) - f < NADA;

  return {
    pasa(q) {
      if (g) mover(g, q);
      else if (q.p) {
        const f0 = altoEn(q.p.p, mundo.islas());
        g = {
          id: numero(),
          x: q.x,
          y: q.y,
          p: q.p.p,
          base: mundo.tierra(),
          f0,
          va: f0,
          vel: 0,
          meta: f0,
          tira: false,
          escrito: f0,
          cuando: 0,
          salpica: 0,
        };
      }
      return false;
    },
    suelta() {
      const t = g;
      if (!t || (!t.tira && enLaCima(t.f0))) return false;
      if (!t.tira) t.meta = unoMas(t.f0);
      if (estorba(t) || Math.abs(t.meta - t.f0) < NADA) return false;
      escribir(t, quieto() ? t.meta : t.va);
      if (!quieto()) suelta = { g: t, hasta: tiempos.ahora() + ASIENTA };
      const { r } = empuje(t, t.meta);
      motas.anillo({ p: t.p, r: r * 0.7, crece: 150, dura: 1.6, fuerte: true });
      motas.anillo({ p: t.p, r: r * 0.7, crece: 210, dura: 2.2, dentroDe: 0.25 });
      motas.polvo(t.p, ALTURA[nivelDe(t.meta)], 10, 90);
      sacudir(t.p, r * 1.5, 1);
      return true;
    },
    olvida() {
      g = null;
    },
    avanza(dt) {
      if (g?.tira) tirar(g, dt, false);
      if (!suelta) return;
      tirar(suelta.g, dt, true);
      if (tiempos.ahora() > suelta.hasta) asentar();
    },
    seMueve: () => suelta !== null,
    asienta: asentar,
    muestra(c, q) {
      if (g?.tira) return estorba(g) ? [T.built, true] : [T.becomes[nivelDe(g.meta)]];
      if (!q?.p) return null;
      const { p, nivel: n } = q.p,
        f0 = altoEn(p, mundo.islas()),
        mal = estorba({ p, f0, meta: unoMas(f0) });
      marcar(c, vista, p, ALTURA[n], n ? 58 : 74, !mal);
      if (mal) return [T.built, true];
      return [!n ? T.island : enLaCima(f0) ? T.peak : T.both];
    },
  };
}
