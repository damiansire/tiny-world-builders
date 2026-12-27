/* The whole ground, from the lowest step to the highest. It is a picture until the planet turns or changes. */
import { TAU, TINTA, type Lienzo } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { OBRAS, type ObraPuesta } from './lugares';
import type { Tono } from './luz';
import { R } from './malla';
import type { Mundo } from './mundo';
import { MUROS, crearMuros } from './muros';
import { crearNoche } from './noche';
import type { Paisaje } from './paisaje';
import { ALTURA, HUNDE, PRADO, escalonDe } from './relieve';
import { SOMBRA } from './sombras';
import { redondel, type Trazo } from './trazo';
import { alrededor, ejesEn, type V3 } from './vector';

/** Who paints on the ground while it is being painted. */
export interface Encima {
  /** Adds to the path the shadows that fall on that step. */
  sombras(ctx: Lienzo, escalon: number): void;
  /** What that step hides, because it stands behind it. */
  tapado(ctx: Lienzo, escalon: number): void;
}
const LOSAS = 18,
  /** How wide the line around the top of a hill is. */
  ORILLA = 3.4;

export type Suelo = ReturnType<typeof crearSuelo>;
export function crearSuelo(
  mundo: Mundo,
  paisaje: Paisaje,
  camara: Camara,
  trazo: Trazo,
  tono: Tono,
) {
  const { cam, ver } = camara,
    { region, borde, pedazos, mancha } = trazo,
    muros = crearMuros(camara, trazo, tono),
    noche = crearNoche();
  /** The paved ground of the buildings that were already there. */
  const solares = OBRAS.flatMap((o) => {
    const r = RADIO[o.id];
    return r ? [{ o, fuera: redondel(o.n, r, 40), raya: redondel(o.n, r - 12, 40) }] : [];
  });

  function mar(ctx: Lienzo): void {
    const { E } = cam,
      { arena, agua, espuma, hondo } = paisaje.mares(),
      hundido = R - HUNDE;
    const pintar = (reg: typeof agua, r: number, color: string): void => {
      ctx.beginPath();
      region(ctx, reg, r);
      ctx.fillStyle = color;
      ctx.fill();
    };
    pintar(arena, R, '#f2dfb0');
    ctx.save();
    ctx.beginPath();
    region(ctx, agua, R);
    ctx.lineWidth = 3.4 * E;
    ctx.strokeStyle = '#a88557';
    ctx.stroke();
    ctx.fillStyle = '#c39c66';
    ctx.fill();
    ctx.clip();
    pintar(agua, hundido, '#5cc3cc');
    pintar(hondo, hundido, '#41a3bf');
    ctx.beginPath();
    borde(ctx, espuma, hundido);
    ctx.lineWidth = 3 * E;
    ctx.strokeStyle = 'rgba(240, 253, 250, 0.75)';
    ctx.setLineDash([26 * E, 15 * E, 9 * E, 18 * E]);
    ctx.stroke();
    ctx.restore();
  }
  function arroyos(ctx: Lienzo, k: number): void {
    const { E } = cam,
      lista = paisaje.arroyos().pedazos[k];
    if (!lista.length) return;
    ctx.beginPath();
    pedazos(ctx, lista, R + ALTURA[k as 0]);
    ctx.lineWidth = 9 * E;
    ctx.strokeStyle = k > 1 ? '#d8d4e8' : '#e4cf9c';
    ctx.stroke();
    ctx.lineWidth = 3 * E;
    ctx.strokeStyle = '#8a7a86';
    ctx.stroke();
    ctx.fillStyle = '#6fcbd4';
    ctx.fill();
  }
  function caminos(ctx: Lienzo, k: number): void {
    const { E } = cam,
      { pedazos: vias, piedritas } = paisaje.vias(),
      h = ALTURA[k as 0];
    if (!vias[k].length) return;
    ctx.beginPath();
    pedazos(ctx, vias[k], R + h);
    ctx.lineWidth = 7 * E;
    ctx.strokeStyle = '#b98f63';
    ctx.stroke();
    ctx.fillStyle = '#f3e0b8';
    ctx.fill();
    if (E < 0.5 * cam.dpr) return;
    ctx.beginPath();
    for (const [n, r] of piedritas[k]) mancha(ctx, n, r, h);
    ctx.fillStyle = '#dcc08f';
    ctx.fill();
  }
  function solar(ctx: Lienzo, { o, fuera, raya }: (typeof solares)[number], k: number): void {
    const { E } = cam;
    if (escalonDe(mundo.tierra(), o.c) !== k || ver(o.n)[2] < -0.2) return;
    ctx.beginPath();
    pedazos(ctx, [fuera], R + ALTURA[k as 0]);
    ctx.lineWidth = 6 * E;
    ctx.strokeStyle = '#b39a7a';
    ctx.stroke();
    ctx.fillStyle = '#e6d3b4';
    ctx.fill();
    ctx.beginPath();
    pedazos(ctx, [raya], R + ALTURA[k as 0]);
    ctx.lineWidth = 2.4 * E;
    ctx.strokeStyle = '#c9b08a';
    ctx.setLineDash([16 * E, 8 * E]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  /** The paving of a square: rings of slabs around its middle. */
  function plaza(ctx: Lienzo, n: V3, k: number): void {
    if (ver(n)[2] < -0.12) return;
    const [e, g] = ejesEn(n),
      h = ALTURA[k as 0];
    ctx.beginPath();
    pedazos(
      ctx,
      [66, 54, 42].map((q) => redondel(n, q, 36)),
      R + h,
    );
    for (let i = 0; i < LOSAS; i++)
      for (const [a, b, giro] of [
        [42, 54, 0],
        [54, 66, 0.5],
      ]) {
        const an = ((i + giro) / LOSAS) * TAU,
          p = camara.en(alrededor(n, e, g, an, a / R), h),
          q = camara.en(alrededor(n, e, g, an, b / R), h);
        if (p[2] < 0) continue;
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
      }
    ctx.lineWidth = 2.2 * cam.E;
    ctx.strokeStyle = '#d3b483';
    ctx.stroke();
  }
  /** What lies flat on a step of the ground. */
  function llano(ctx: Lienzo, k: number, encima: Encima): void {
    arroyos(ctx, k);
    for (const s of solares) solar(ctx, s, k);
    caminos(ctx, k);
    for (const c of mundo.plazas())
      if (escalonDe(mundo.tierra(), c) === k) plaza(ctx, paisaje.nodos().get(c)!, k);
    ctx.beginPath();
    encima.sombras(ctx, k);
    ctx.fillStyle = SOMBRA;
    ctx.fill();
  }

  function pintar(ctx: Lienzo, encima: Encima): void {
    const { cx, cy, E } = cam;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cam.W, cam.H);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, R * E, 0, TAU);
    ctx.lineWidth = 7 * E;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
    ctx.fillStyle = '#a3cf94';
    ctx.fill();
    for (const [reg, color] of PRADO) {
      ctx.beginPath();
      region(ctx, reg, R);
      ctx.fillStyle = color;
      ctx.fill();
    }
    mar(ctx);
    llano(ctx, 0, encima);
    paisaje.pisos().forEach((reg, i) => {
      const k = i + 1,
        { orilla, cima } = MUROS[i];
      encima.tapado(ctx, k);
      if (!hay(reg)) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      muros.deFrente(ctx, reg, k);
      ctx.beginPath();
      region(ctx, reg, R + ALTURA[k as 1]);
      ctx.lineWidth = ORILLA * E;
      ctx.strokeStyle = orilla;
      ctx.stroke();
      ctx.fillStyle = cima;
      ctx.fill();
      llano(ctx, k, encima);
    });

    // Only over what is already painted: the sky stays as it is.
    ctx.globalCompositeOperation = 'source-atop';
    ctx.setTransform(R * E, 0, 0, -R * E, cx, cy);
    for (const [banda, color] of noche) {
      ctx.fillStyle = color;
      ctx.fill(banda);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }

  return {
    pintar,
    /** The hills past the rim that still peep over it. */
    deAtras(ctx: Lienzo): void {
      paisaje.pisos().forEach((reg, i) => muros.deAtras(ctx, reg, i + 1));
    },
    /**
     * Paints of one color the hills that can hide a foot, with their walls: higher than `h`, and nearer than `hondo`
     * from the middle of the planet. The ones that are farther than somebody are behind them.
     */
    silueta(ctx: Lienzo, h: number, hondo: number): void {
      const { cx, cy, E } = cam;
      paisaje.pisos().forEach((reg, i) => {
        const alta = ALTURA[(i + 1) as 1],
          r = R + alta;
        if (alta <= h || hondo >= r || !hay(reg)) return;
        ctx.beginPath();
        muros.silueta(ctx, reg, i + 1, hondo);
        ctx.fill();
        // Over a ball, what is nearer than something is a disc.
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, Math.sqrt(r * r - hondo * hondo) * E, 0, TAU);
        ctx.clip();
        ctx.beginPath();
        region(ctx, reg, r);
        ctx.fill();
        ctx.lineWidth = ORILLA * E;
        ctx.stroke();
        ctx.restore();
      });
    },
  };
}
const hay = ({
  campo,
  umbral,
  finos,
}: {
  campo: Float32Array;
  umbral: number;
  finos: readonly unknown[];
}): boolean => finos.length > 0 || campo[0] >= umbral;
/** How wide the ground of each building is. */
const RADIO: Partial<Record<ObraPuesta['id'], number>> = {
  tesoreria: 104,
  mercado: 100,
  baliza: 56,
};
