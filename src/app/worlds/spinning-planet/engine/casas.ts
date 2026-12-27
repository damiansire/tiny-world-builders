/* The houses, as bodies: the same colors, windows and ink that they have seen from the front. */
import { azar, limitar } from '../../../drawings/azar';
import { ALTO_DE_PISO as PISO } from '../../../drawings/casas';
import { TAU, salePasado, type Lienzo } from '../../../drawings/pincel';
import { charco, luzDeAdentro } from './calle';
import { figura, silueta, torre } from './redondo';
import { solido, type Solido } from './solido';
import type { Casa, Estilo } from './tipos';
import { toldo } from './toldo';
import type { V3 } from './vector';
import { disco, enTinta, type Volumen } from './volumen';

const MADERA = '#a8704a',
  ZOCALO = '#c9b48f';
const PAREDES: Readonly<Record<Estilo, string>> = {
  gema: '#fbeede',
  hongo: '#f3e3c8',
  taller: '#dcefe9',
};
export interface Medidas {
  readonly w: number;
  readonly d: number;
  /** Up to the roof. */
  readonly alto: number;
  readonly techo: number;
}
export function medidas({
  ancho,
  pisos,
  estilo,
}: Pick<Casa, 'ancho' | 'pisos' | 'estilo'>): Medidas {
  const alto = 8 + pisos * PISO,
    w = ancho * 0.86;
  if (estilo === 'hongo') return { w, d: w, alto, techo: 40 + ancho * 0.24 };
  return { w: ancho, d: 76, alto, techo: estilo === 'gema' ? 50 + ancho * 0.14 : 40 };
}

// --- What is on a wall, with the canvas already laid on it ----------------------------------------------
function ventana(v: Volumen, x: number, y: number, estilo: Estilo): void {
  const { ctx } = v.f,
    a = estilo === 'hongo' ? 10 : 12;
  if (estilo === 'hongo') disco(ctx, x, y, 10);
  else {
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 12, 20, 24, estilo === 'gema' ? 10 : 2);
  }
  enTinta(ctx, luzDeAdentro(v));
  ctx.beginPath();
  ctx.moveTo(x - 10, y);
  ctx.lineTo(x + 10, y);
  ctx.moveTo(x, y - a);
  ctx.lineTo(x, y + a);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (estilo === 'hongo') return;
  ctx.beginPath();
  ctx.rect(x - 13, y + 12, 26, 5);
  enTinta(ctx, v.deNoche(MADERA), 2);
}
function puerta(v: Volumen, estilo: Estilo): void {
  const { ctx } = v.f;
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(-11, -31);
  ctx.arc(0, -31, 11, Math.PI, 0);
  ctx.lineTo(11, 0);
  ctx.closePath();
  enTinta(ctx, v.deNoche(estilo === 'taller' ? '#e0803c' : '#55b7a3'));
  disco(ctx, 0, -30, 4);
  v.rellenar(luzDeAdentro(v));
}

// --- The walls ------------------------------------------------------------------------------------------
function pisoRedondo(v: Volumen, { estilo }: Casa, { w }: Medidas, p: number): void {
  const y = 8 + p * PISO,
    r = w / 2,
    vanos = 7;
  v.deCanto(y);
  torre(v, [r, 0], [r - 1, PISO], PAREDES[estilo]);
  if (p) {
    silueta(v, [
      [r + 2, -3],
      [r + 2, 3],
    ]);
    figura(v, v.deNoche(MADERA), 2);
  }
  for (let i = 0; i < vanos; i++) {
    const a = (i / vanos) * TAU,
      sx = Math.sin(a),
      cz = Math.cos(a);
    if (v.hondo(sx, 0, cz) < 0.12) continue;
    v.enPared([sx * (r + 0.5), y, cz * (r + 0.5)], [cz, 0, -sx], [0, -1, 0]);
    if (!i && !p) puerta(v, estilo);
    else ventana(v, 0, -PISO / 2, estilo);
  }
}
const LADOS = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
] as const;
function pisoRecto(v: Volumen, { estilo, pisos }: Casa, { w, d }: Medidas, p: number): void {
  const { ctx } = v.f,
    y = 8 + p * PISO;
  v.caja([0, y, 0], [w, PISO, d], PAREDES[estilo]);
  for (const [nx, nz] of LADOS) {
    if (v.hondo(nx, 0, nz) < 0.04) continue;
    const ancho = nz ? w : d,
      vanos = Math.max(1, Math.round(ancho / 48));
    v.enPared([(nx * w) / 2, y, (nz * d) / 2], [nz, 0, -nx], [0, -1, 0]);
    // The eaves darken the top of the wall.
    ctx.fillStyle = 'rgba(80, 40, 90, 0.14)';
    ctx.fillRect(-ancho / 2, -PISO, ancho, p === pisos - 1 ? 15 : 7);
    if (p) {
      ctx.beginPath();
      ctx.roundRect(-ancho / 2 - 3, -3.5, ancho + 6, 7, 2);
      enTinta(ctx, v.deNoche(MADERA), 2.2);
    }
    for (let i = 0; i < vanos; i++) {
      const x = -ancho / 2 + (ancho / vanos) * (i + 0.5);
      if (nz !== 1 || p || i !== Math.floor(vanos / 2)) ventana(v, x, -PISO / 2, estilo);
      else {
        ctx.translate(x, 0);
        puerta(v, estilo);
        ctx.translate(-x, 0);
      }
    }
  }
}

// --- The roofs ------------------------------------------------------------------------------------------
const ROSAS = ['#f0167f', '#e90464', '#f637a8', '#e0106f', '#ff5cb8'];
/** The cut of a gem, laid as a roof: a wide belt, a narrower one turned half a step, and a table. */
function gema(w: number, d: number, y: number, T: number): Solido {
  const N = 8,
    vs: V3[] = [],
    cs: number[][] = [];
  const cinta = (e: number, alto: number, giro: number): void => {
    for (let i = 0; i < N; i++) {
      const a = ((i + giro) / N) * TAU,
        x = Math.cos(a),
        z = Math.sin(a),
        k = 1 / Math.max(Math.abs(x), Math.abs(z)) ** 0.62;
      vs.push([x * k * w * 0.5 * e, y + alto, z * k * d * 0.5 * e]);
    }
  };
  cinta(1.2, 0, 0.5);
  cinta(1, T * 0.46, 0);
  cinta(0.52, T, 0.5);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    cs.push(
      [i, j, N + j],
      [N + i, N + j, i],
      [N + j, N * 2 + i, N * 2 + j],
      [N + i, N + j, N * 2 + i],
    );
  }
  const vuelta = Array.from({ length: N }, (_, i) => i);
  cs.push(
    vuelta.map((i) => N * 2 + i),
    vuelta,
  );
  return solido(vs, cs);
}
/** [turn, height, size]: they are stuck to the cap, and go around with the house. */
const LUNARES = [
  [0.3, 0.55, 11],
  [1.35, 0.3, 9],
  [2.2, 0.68, 10],
  [3.1, 0.35, 11],
  [4.1, 0.6, 9],
  [4.9, 0.3, 10],
  [5.7, 0.75, 8],
  [0.9, 0.9, 9],
  [3.6, 0.92, 8],
] as const;
function sombrero(v: Volumen, r: number, T: number, semilla: number, y0: number): void {
  const { f } = v,
    { ctx } = f;
  const mancha = (x: number, y: number, rx: number, ry: number, color: string): void => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    v.rellenar(v.deNoche(color));
  };
  v.deCanto(y0);
  silueta(
    v,
    [
      [r * 0.9, -7],
      [r, 2],
      [r * 0.97, T * 0.3],
      [r * 0.84, T * 0.6],
      [r * 0.58, T * 0.86],
      [r * 0.24, T * 0.99],
      [0, T],
    ],
    14,
  );
  figura(v, v.deNoche('#d9603f'));
  ctx.save();
  ctx.clip();
  const cy = -T * 0.42 * f.len,
    ry = Math.max(r * f.k, T * 0.62 * f.len);
  ctx.fillStyle = v.deNoche('#b9472f');
  ctx.fillRect(-r * 1.3, -T * 2, r * 2.6, T * 4);
  mancha(f.lx * r * 0.28, cy - f.ly * ry * 0.26, r * 0.98, ry * 1.12, '#d9603f');
  mancha(f.lx * r * 0.62, cy - f.ly * ry * 0.62, r * 0.5, ry * 0.42, '#ee8a63');
  ctx.restore();
  const giro = azar(semilla * 3.1) * 6;
  for (const [a, t, q] of LUNARES) {
    const b = (1 - t) * 1.45,
      cr = Math.sin(b),
      alto = Math.cos(b),
      sa = Math.sin(a + giro),
      ca = Math.cos(a + giro),
      lejos = cr * r * 0.98;
    if (v.hondo(sa * cr, alto + 0.12, ca * cr) < 0.06) continue;
    v.enPared(
      [sa * lejos, y0 + alto * T * 0.98, ca * lejos],
      [ca, 0, -sa],
      [sa * alto, (-cr * T) / r, ca * alto],
    );
    ctx.beginPath();
    ctx.ellipse(0, 0, q, q * 0.85, 0, 0, TAU);
    v.rellenar(v.tono('#fff1dc', f.noche * 0.8));
  }
}

/** The pool of light in front of the door, at night: from the wall to its middle, and how big it is. */
export const LUZ_DE_LA_PUERTA = { lejos: 18, radio: 44 };

// --- The whole house ------------------------------------------------------------------------------------
/** Between the arrival of one piece and the next, and what each one takes. In seconds. */
const ENTRE_S = 0.09,
  TARDA_S = 0.46;
const llega = (edad: number, k: number): number => limitar((edad - k * ENTRE_S) / TARDA_S, 0, 1);
/** How old a house has to look so that its new floor is already there and only the roof is still moving. */
export const edadConPisos = (pisos: number): number => (pisos + 1) * ENTRE_S + TARDA_S;

/** `edad` is how long ago it began to put itself together, in seconds. Each piece comes after the one below. */
export function dibujarCasa(v: Volumen, casa: Casa, edad = Infinity): void {
  const { f } = v,
    { ctx, ox, oy } = f,
    m = medidas(casa),
    { w, d, alto, techo } = m,
    redonda = casa.estilo === 'hongo';
  let k = 0;
  const pieza = (dibujar: (ctx: Lienzo) => void, sube = 150): void => {
    const p = llega(edad, k++),
      falta = (1 - salePasado(p)) * sube;
    if (p <= 0) return;
    if (p < 1) {
      f.ox += f.ux * falta;
      f.oy += f.uy * falta;
    }
    ctx.globalAlpha = Math.min(1, p * 3) * f.alfa;
    dibujar(ctx);
    v.recto();
    f.ox = ox;
    f.oy = oy;
    ctx.globalAlpha = f.alfa;
  };

  if (edad > 1) charco(v, 0, d / 2 + LUZ_DE_LA_PUERTA.lejos, LUZ_DE_LA_PUERTA.radio);
  pieza(() => {
    if (!redonda) v.caja([0, -6, 0], [w + 13, 14, d + 13], ZOCALO);
    else {
      v.deCanto();
      torre(v, [w / 2 + 7, -6], [w / 2 + 6, 8], ZOCALO);
    }
  }, 40);
  for (let p = 0; p < casa.pisos; p++)
    pieza(() => (redonda ? pisoRedondo : pisoRecto)(v, casa, m, p));
  if (redonda) {
    pieza(() => sombrero(v, w / 2 + 22, techo, casa.c, alto - 2), 190);
    return;
  }
  pieza(() => v.caja([w * 0.24, alto + techo * 0.3, -d * 0.16], [15, techo * 0.95, 15], '#b98a6a'));
  if (casa.estilo === 'taller') {
    pieza(
      () => toldo(v, { W: w + 26, D: d + 28, W1: w * 0.74, D1: 22, y: alto - 4, T: techo }),
      190,
    );
    return;
  }
  // The faces of the gem come one by one.
  const cara = (i: number): number | null => {
    const p = llega(edad, k + i * 0.35);
    return p <= 0 ? null : (1 - salePasado(p)) * 130;
  };
  v.pintar(
    v.guardar(`gema${w}|${alto}`, () => gema(w, d, alto - 2, techo)),
    (i) => ROSAS[(i * 7) % 5],
    { vuela: edad > (k + 34 * 0.35) * ENTRE_S + 0.6 ? null : cara },
  );
}
