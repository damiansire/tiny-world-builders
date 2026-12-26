/* One piece on the screen: its pictures, and everything that moves on it. */
import { limitar } from '../../../drawings/azar';
import { TINTA, salePasado } from '../../../drawings/pincel';
import type { Adorno } from './adornos';
import { cajaDeCaida, dibujarAgua, dibujarCaida } from './agua';
import { dibujarBanderin, dibujarHumo } from './aire';
import type { Angie } from './angie';
import type { Camara } from './camara';
import { armar } from './casa';
import { LUGAR_EN } from './inicio';
import type { Lugares } from './lugares';
import { altura, ver } from './mapa';
import { TARDA_UN_BROTE, saltando, type PiezaVista } from './oleada';
import { PORTES, type Estampas } from './plantas';
import { loQueOcupa, type Retratos } from './retratos';
import type { Caja } from './suelo';
import type { Suelo } from './terreno';
import { cara, normal, sombrea } from './trazos';
import type { Vecinos } from './vecinos';

/** In seconds: how long a piece shakes, when what was asked cannot be done there. */
const TIEMBLA = 0.4;

/** What moves on a piece goes out of it: the smoke and the flag over its roof, and whoever stands on it. */
const SOBRESALE = { lados: 44, arriba: 92, abajo: 14 };

/**
 * All that is seen because of a piece: a building is wider than its ground, and the water that falls from the edge
 * is longer than a house. Whatever leaves the screen is left out by this, never by where its middle is.
 */
export function loQueAbarca({ c, d, adornos }: PiezaVista, lugares: Lugares): Caja {
  const lugar = LUGAR_EN.get(c.id),
    cajas = [loQueOcupa(c, d), ...d.alVacio.map((k) => cajaDeCaida(c, k))];
  if (lugar) cajas.push(lugares.caja(lugar, d.nivel));
  for (const { planta, x, y, h, e } of adornos) {
    const [lados, arriba, abajo] = PORTES[planta].caja,
      [px, py] = ver(x, y, h);
    cajas.push({
      x: px - lados * e,
      y: py - arriba * e,
      w: lados * 2 * e,
      h: (arriba + abajo) * e,
    });
  }
  const x = Math.min(...cajas.map((o) => o.x)) - SOBRESALE.lados,
    y = Math.min(...cajas.map((o) => o.y)) - SOBRESALE.arriba;
  return {
    x,
    y,
    w: Math.max(...cajas.map((o) => o.x + o.w)) + SOBRESALE.lados - x,
    h: Math.max(...cajas.map((o) => o.y + o.h)) + SOBRESALE.abajo - y,
  };
}

interface Partes {
  readonly camara: Camara;
  readonly suelo: Suelo;
  readonly retratos: Retratos;
  readonly estampas: Estampas;
  readonly angie: Angie;
  readonly vecinos: Vecinos;
  readonly quieto: () => boolean;
}

export function crearPintor(ctx: CanvasRenderingContext2D, partes: Partes) {
  const { suelo, retratos, estampas, angie, vecinos, quieto } = partes,
    { cam } = partes.camara,
    { canvas } = ctx,
    /** The pieces that shake, and since when. */
    tiemblan = new Map<number, number>();

  /** Where a point of the planet is, in dots. The view moves by whole dots: the pictures stay sharp. */
  const enPixeles = (x: number, y: number, E: number): [number, number] => [
    Math.round(canvas.width / 2 - cam.x * E) + x * E,
    Math.round(canvas.height / 2 - cam.y * E) + y * E,
  ];
  function enElPlaneta(): void {
    const E = cam.z * cam.dpr;
    ctx.setTransform(E, 0, 0, E, ...enPixeles(0, 0, E));
  }

  /** A plant, that leans with the wind from its foot. */
  function plantar(a: Adorno, crece: number, sube: number, t: number): void {
    const s = estampas.de(a.planta, a.v, retratos.nitidez()),
      rafaga = Math.sin(t * 1.5 + a.x * 0.012 + a.y * 0.006) + 0.5 * Math.sin(t * 3.1 + a.x * 0.05),
      sopla = quieto() ? 0 : -rafaga * 0.028 * PORTES[a.planta].viento,
      [x, y] = ver(a.x, a.y, a.h),
      E = cam.z * cam.dpr,
      e = E * a.e * crece;
    ctx.setTransform(e, 0, sopla * e, e, ...enPixeles(x, y - sube, E));
    ctx.drawImage(s.img, s.x, s.y, s.w, s.h);
  }

  /** The piece of ground jumps with what it carries, and its cut is seen. */
  function saltaElSuelo({ c, d }: PiezaVista, sube: number): void {
    if (sube < 0.4) return;
    const q = c.q.map((p) => ver(...p, altura(d.nivel))),
      trazar = (dy: number): void => {
        ctx.beginPath();
        for (const [x, y] of q) ctx.lineTo(x, y - dy);
        ctx.closePath();
      };
    trazar(0);
    ctx.fillStyle = 'rgba(43,27,51,0.35)';
    ctx.fill();
    for (const k of c.frentes) {
      const [ax, ay] = q[k],
        [bx, by] = q[(k + 1) % 4],
        [nx] = normal(c.q[k], c.q[(k + 1) % 4]),
        color = sombrea(d.nivel ? '#c99f74' : '#62c4cb', nx);
      cara(ctx, [[ax, ay - sube], [ax, ay + 3], [bx, by + 3], [bx, by - sube]], color, TINTA, 2); // prettier-ignore
    }
    ctx.save();
    trazar(sube);
    ctx.clip();
    suelo.estampar(ctx, sube);
    ctx.restore();
    trazar(sube);
    ctx.lineWidth = 2;
    ctx.strokeStyle = TINTA;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  /** Plants, Angie and the neighbours, one in front of the other. */
  function pintarLoSuelto(v: PiezaVista, sube: number, t: number, viento: number): void {
    const crece = v.brote < 0 ? 1 : salePasado(limitar((t - v.brote) / TARDA_UN_BROTE, 0, 1)),
      gente: { readonly y: number; dibujar(): void }[] = [];
    if (angie.en() === v.c.id) gente.push({ y: angie.y(), dibujar: () => angie.dibujar(ctx, t) });
    for (const n of vecinos.todos())
      if (n.en === v.c.id)
        gente.push({ y: n.sitio[1], dibujar: () => vecinos.dibujar(ctx, n, viento) });
    gente.sort((a, b) => a.y - b.y);
    const pasan = (hasta: number): void => {
      while (gente.length && gente[0].y <= hasta) {
        enElPlaneta();
        gente.shift()!.dibujar();
      }
    };
    for (const a of v.adornos) {
      pasan(a.y);
      plantar(a, crece, sube, viento);
    }
    pasan(Infinity);
  }

  function temblor(i: number, t: number): number {
    const desde = tiemblan.get(i);
    if (desde === undefined) return 0;
    const u = (t - desde) / TIEMBLA;
    if (u < 1) return Math.sin(u * 20) * 4 * (1 - u);
    tiemblan.delete(i);
    return 0;
  }

  return {
    enElPlaneta,
    temblar(i: number, t: number): void {
      tiemblan.set(i, t);
    },
    tiembla: () => tiemblan.size > 0,
    /** `viento` is the time of what sways: it does not go on when the world is still. */
    pintar(v: PiezaVista, t: number, viento: number): void {
      const { c, d } = v,
        foto = retratos.de(c.id),
        salto = saltando(v, t),
        // The room over a path is in front of who goes under it.
        sobreElCamino = !!d.volumen?.base,
        estampar = (f: typeof foto.atras) => f && ctx.drawImage(f.img, f.x, f.y, f.w, f.h),
        nacer = () => armar(ctx, v.nace!.casa, t - v.nace!.t, v.nace!.desde, c.id);
      ctx.save();
      ctx.translate(temblor(c.id, t), 0);
      if (salto) {
        const [x, y] = ver(c.x, c.y, altura(d.nivel));
        if (!foto.tapa) saltaElSuelo(v, salto.dy);
        ctx.translate(x, y - salto.dy);
        ctx.scale(salto.sx, salto.sy);
        ctx.translate(-x, -y);
      }
      estampar(foto.tapa);
      if (d.nivel === 0) dibujarAgua(ctx, c, d, viento, quieto());
      if (v.nace && !sobreElCamino) nacer();
      else estampar(foto.atras);
      pintarLoSuelto(v, salto?.dy ?? 0, t, viento);
      enElPlaneta();
      if (salto) ctx.translate(0, -salto.dy);
      if (v.nace && sobreElCamino) nacer();
      else estampar(foto.frente);
      ctx.restore();
      if (d.chimenea && !v.nace) dibujarHumo(ctx, c, d.volumen!, viento);
      if (d.torre && !v.nace) dibujarBanderin(ctx, v, viento);
      for (const k of d.alVacio) dibujarCaida(ctx, c, k, viento);
    },
  };
}
