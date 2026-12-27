/* All that stands, in one list: what it is, where, how much it takes, and how it is painted. */
import { computed } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import { dibujarCasa, dibujarHumo, loQueOcupa, loQueTarda } from '../../../drawings/casas';
import { TINTA, bola } from '../../../drawings/pincel';
import { cosa, type Cosa } from './a-la-vista';
import type { Aguas } from './aguas';
import type { Camara } from './camara';
import { FIJAS } from './derivar';
import { ALZA, C, celda, mezcla } from './mapa';
import type { Mundo } from './mundo';
import type { Plano } from './plano';
import type { Puentes } from './puentes';
import { fondoDeCasa, type Sellos } from './sellos';
import type { Tiempos } from './tiempos';
import type { Casa, Desnivel, Farol, Lienzo, Planta, Plaza, Puente, Punto3 } from './tipos';

/** What a step is called, wherever it is asked about. */
export const claveDe = (que: 'escalera' | 'cascada', { c, d }: Desnivel): string =>
  `${que}${c}:${d}`;
export const claveDePlanta = ({ id, tipo }: Planta): string => `planta${id}${tipo}`;
export const claveDeFuente = ({ celdas }: Plaza): string => `fuente${celdas[0].c}`;
/** What looks away from us is behind its own terrace. */
export const seMira = ({ d }: Desnivel): boolean => d !== 1;
export const tamanoDeFuente = ({ lado }: Plaza): number => Math.min(1.25, 0.24 + lado * 0.17);

/** How much each plant leans with the wind. */
const VAIVEN: Partial<Record<Planta['tipo'], number>> = {
  nenufar: 0,
  pino: 0.012,
  pinoNevado: 0.012,
  flor: 0.07,
  junco: 0.07,
};
const BANDERAS = ['#f0167f', '#ffd46a', '#4fb39c', '#c9b6ff', '#ff9a86'];

export function crearCosas(
  mundo: Mundo,
  { cam, P, en, sitios }: Camara,
  { pararse, estampar, suelto }: Plano,
  sellos: Sellos,
  tiempos: Tiempos,
  puentes: Puentes,
  aguas: Aguas,
  quieto: () => boolean,
) {
  const viento = (t: number, u: number, v: number): number =>
    quieto() ? 0 : Math.sin(t * 1.25 + u * 0.011 + v * 0.007) + 0.4 * Math.sin(t * 2.9 + u * 0.05);

  function planta(p: Planta): Cosa {
    const s = sellos.planta(p.tipo, p.id),
      clave = claveDePlanta(p),
      flota = p.tipo === 'nenufar',
      vaiven = VAIVEN[p.tipo] ?? 0.02,
      e = p.e * (vaiven === 0.07 || flota ? 1.1 : 1.08);
    return cosa({
      planta: p,
      clave,
      u: p.u,
      v: p.v,
      nivel: p.nivel,
      media: s.w * 0.42,
      alto: s.py * p.e,
      e,
      sombra: flota ? 0 : 0.42,
      sello: () => s,
      pinta(ctx, t) {
        const x = tiempos.crece(clave);
        if (x <= 0) return;
        if (flota) P.y += (10 + (quieto() ? 0 : Math.sin(t * 1.4 + p.id) * 1.2)) * P.s;
        const ladeo = vaiven * viento(t, p.u, p.v) + tiempos.sacudon(clave, 16, 0.16, 3.4);
        estampar(ctx, s, e * x, ladeo, 1 + (1 - x) * 0.3);
      },
    });
  }
  function casa(h: Casa): Cosa {
    const { alto, media } = loQueOcupa(h),
      clave = `casa${h.id}`;
    return cosa({
      casa: h,
      u: (h.i + h.an / 2) * C,
      v: h.j * C + 7,
      nivel: mundo.tierra()[celda(h.i, h.j)],
      media,
      alto: alto + 20,
      sombra: 0.8,
      sello: () => (tiempos.armado(h.id) === null ? sellos.casa(h) : null),
      pinta(ctx, t) {
        const edad = tiempos.armado(h.id);
        if (edad !== null) {
          pararse(ctx);
          // The garden comes with the roof, that is the last one.
          const a = ctx.globalAlpha;
          ctx.globalAlpha = a * limitar(1 + (edad - loQueTarda(h)) * 4, 0, 1);
          fondoDeCasa(ctx, h);
          ctx.globalAlpha = a;
          dibujarCasa(ctx, h, edad);
          return;
        }
        const b = tiempos.sacudon(clave, 22, 0.05, 6);
        estampar(ctx, sellos.casa(h), 1 + b, 0, 1 - 2 * b);
        if (quieto()) return;
        pararse(ctx);
        const { img } = sellos.estampa('pompa', [20, 20, 10, 10], (c) => bola(c, 0, 0, 10, '#fff'));
        dibujarHumo(ctx, h, t, (x, y, r) => ctx.drawImage(img, x - r, y - r, 2 * r, 2 * r));
      },
    });
  }
  const obra = ({ id, i, j, an, du }: (typeof FIJAS)[number]): Cosa =>
    cosa({
      u: (i + an / 2) * C + du,
      v: j * C + 8,
      nivel: mundo.tierra()[celda(i, j)],
      media: (an / 2) * C,
      alto: 240,
      e: 1.02,
      sombra: 0.8,
      sello: () => sellos.obra(id),
      pinta(ctx) {
        const s = sellos.obra(id);
        if (s) estampar(ctx, s, 1.02);
      },
    });
  function farol({ u, v, nivel, clave }: Farol): Cosa {
    const s = sellos.farol();
    return cosa({
      clave,
      u,
      v,
      nivel,
      media: 14,
      alto: 90,
      e: 1.08,
      sombra: 0.42,
      sello: () => s,
      pinta: (ctx) => estampar(ctx, s, 1.08 * tiempos.crece(clave)),
    });
  }
  function* plaza(p: Plaza): Generator<Cosa> {
    const e = tamanoDeFuente(p),
      s = sellos.fuente(),
      clave = claveDeFuente(p);
    yield cosa({
      clave,
      u: p.u,
      v: p.v - 14 * e,
      nivel: p.nivel,
      media: 66 * e,
      alto: 100 * e,
      e,
      sombra: 0.42,
      sello: () => s,
      pinta(ctx, t) {
        const x = tiempos.crece(clave);
        if (x <= 0) return;
        estampar(ctx, s, e * x);
        aguas.fuente(ctx, t, e * x);
      },
    });
    yield cosa({
      u: ((p.i0 + p.i1 + 1) / 2) * C,
      v: (p.j1 + 1) * C - 5,
      nivel: p.nivel,
      media: ((p.i1 - p.i0 + 1) / 2) * C,
      alto: 90,
      pinta: (ctx, t) => banderines(ctx, p, t),
    });
  }
  /** Bunting between the two lamps at the back of a square. */
  function banderines(ctx: Lienzo, p: Plaza, t: number): void {
    suelto(ctx);
    const u0 = p.i0 * C + 4,
      u1 = (p.i1 + 1) * C - 4,
      v = (p.j1 + 1) * C - 4,
      h = p.nivel * ALZA + 80,
      n = Math.round((u1 - u0) / 24);
    const cuerda = Array.from({ length: n * 2 + 1 }, (_, k): Punto3 => {
      const x = k / (n * 2);
      return [mezcla(u0, u1, x), v, h - 104 * x * (1 - x)];
    });
    const pts = sitios(cuerda).map((p) => {
      en(...p);
      return [P.x, P.y, P.s] as const;
    });
    ctx.beginPath();
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.lineWidth = 2.2 * cam.S;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
    for (let k = 0; k < n; k++) {
      const [x, y, s] = pts[2 * k + 1],
        w = 7 * s,
        b = quieto() ? 0 : Math.sin(t * 2.4 + k * 0.8) * 3 * s;
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + b, y + 17 * s);
      ctx.closePath();
      ctx.lineWidth = 2.6 * s;
      ctx.stroke();
      ctx.fillStyle = BANDERAS[k % 5];
      ctx.fill();
    }
  }
  function* puente(q: Puente): Generator<Cosa> {
    const u = ((q.i0 + q.i1 + 1) / 2) * C,
      media = ((q.i1 - q.i0 + 1) / 2) * C + 20,
      comun = { u, nivel: q.nivel, media, alto: 60 };
    yield cosa({
      ...comun,
      v: (q.j1 + 1) * C + (q.tipo === 'v' ? 14 : 0),
      hondo: q.j1 - q.j0 + 1,
      pinta: (ctx) => puentes.puente(ctx, q, false),
    });
    if (q.tipo === 'h')
      yield cosa({ ...comun, v: q.j0 * C + 2, pinta: (ctx) => puentes.puente(ctx, q, true) });
  }
  function escalera(e: Desnivel): Cosa {
    const deFrente = e.d === 3,
      clave = claveDe('escalera', e);
    return cosa({
      u: (e.i + (deFrente ? e.n / 2 : e.d === 0 ? 1.5 : -0.5)) * C,
      v: deFrente ? e.j * C - 2 : (e.j + e.n) * C - 8,
      nivel: e.a,
      media: deFrente ? (e.n / 2) * C : 25,
      hondo: deFrente ? -1 : e.n - 1,
      alto: (e.de - e.a) * ALZA + 4,
      pinta: (ctx) => puentes.escalera(ctx, e, clave),
    });
  }
  function cascada(q: Desnivel): Cosa {
    const deFrente = q.d === 3;
    return cosa({
      u: (q.i + (deFrente ? q.n / 2 : q.d === 0 ? 1.2 : -0.2)) * C,
      v: deFrente ? q.j * C - 6 : (q.j + q.n) * C - 4,
      nivel: q.a,
      media: deFrente ? (q.n / 2) * C : 25,
      hondo: deFrente ? -1 : q.n - 1,
      alto: (q.de - q.a) * ALZA + 44,
      cuerpo: (q.de - q.a) * ALZA,
      pinta: (ctx, t) => aguas.cascada(ctx, q, t),
    });
  }

  return computed((): readonly Cosa[] => [
    ...mundo.plantas().map(planta),
    ...mundo.casas().map(casa),
    ...FIJAS.map(obra),
    ...mundo.faroles().map(farol),
    ...mundo.plazas().flatMap((p) => [...plaza(p)]),
    ...mundo.puentes().flatMap((q) => [...puente(q)]),
    ...mundo.escaleras().filter(seMira).map(escalera),
    ...mundo.cascadas().filter(seMira).map(cascada),
  ]);
}
