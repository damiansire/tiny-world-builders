/* The houses: three styles, from one to four floors, piece by piece from the ground up. */
import { limitar } from '../../../drawings/azar';
import { TAU, TINTA, bola, figura, salePasado } from '../../../drawings/pincel';
import { hash } from './suelo';
import type { Estilo, Lienzo, Linea, Punto } from './tipos';
import { caja, cara, en, enElCostado, trazo } from './volumen';

/** What is needed to draw a house. `lado` is the side wall that is seen. */
export interface Modelo {
  readonly c: number;
  readonly ancho: number;
  readonly pisos: number;
  readonly estilo: Estilo;
  readonly lado?: number;
}
type Medidas = Omit<Modelo, 'c'>;
interface Pieza {
  readonly x: number;
  readonly y: number;
  readonly dibujar: (ctx: Lienzo) => void;
  /** It does not fly to its place: it appears there. */
  readonly quieta?: boolean;
}

const PISO = 54;
const PARED: Record<Estilo, [luz: string, sombra: string, sol: string]> = {
  gema: ['#fdf1e0', '#d9bfca', '#fffaf0'],
  hongo: ['#f6e7cb', '#d6bc9c', '#fff6e2'],
  taller: ['#dff1ea', '#a7c9c8', '#f2fbf5'],
};
const MADERA = '#a8704a',
  VENTANA = '#ffd96a';
const fondoDe = (w: number) => Math.min(112, 40 + w * 0.36);

function ventana(ctx: Lienzo, estilo: Estilo, flores: string | null): void {
  ctx.beginPath();
  if (estilo === 'hongo') ctx.arc(0, 0, 10.5, 0, TAU);
  else ctx.roundRect(-10.5, -13, 21, 26, estilo === 'gema' ? [10, 10, 2, 2] : 2);
  figura(ctx, VENTANA);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#fff0b0';
  ctx.beginPath();
  ctx.moveTo(-12, 4);
  ctx.lineTo(4, -14);
  ctx.lineTo(-12, -14);
  ctx.fill();
  ctx.restore();
  trazo(ctx, TINTA, 2, () => {
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(0, estilo === 'hongo' ? -10 : -13);
    ctx.lineTo(0, estilo === 'hongo' ? 10 : 13);
  });
  if (!flores) return;
  ctx.beginPath();
  ctx.roundRect(-14, 13, 28, 7, 2);
  figura(ctx, MADERA, 2);
  for (let k = 0; k < 6; k++)
    bola(ctx, -11 + k * 4.4, 11.5 - (k % 2) * 2.6, 3.3, k % 2 ? '#5fae84' : flores);
}
function puerta(ctx: Lienzo, estilo: Estilo): void {
  ctx.beginPath();
  ctx.moveTo(-12, 27);
  ctx.lineTo(-12, -4);
  ctx.arc(0, -4, 12, Math.PI, 0);
  ctx.lineTo(12, 27);
  ctx.closePath();
  figura(ctx, estilo === 'taller' ? '#e0803c' : estilo === 'hongo' ? '#4ea995' : '#55b7a3');
  trazo(ctx, 'rgba(43,27,51,.28)', 1.6, () => {
    ctx.moveTo(-4, 26);
    ctx.lineTo(-4, 6);
    ctx.moveTo(4, 26);
    ctx.lineTo(4, 6);
  });
  ctx.beginPath();
  ctx.arc(0, -4, 4.6, 0, TAU);
  figura(ctx, '#ffe08a', 1.8);
  bola(ctx, 7.6, 11, 1.8, '#ffe08a');
}
const FLOR = ['#ff8fbd', '#ffd25e', '#ffffff', '#c9a8f2'];

/** `ultimo` is the first piece of the last floor. */
function piezasDe(casa: Modelo): { piezas: Pieza[]; ultimo: number } {
  const { c, ancho: w, pisos, estilo, lado = 1 } = casa,
    d = fondoDe(w),
    p = en(lado),
    hd = d / 2,
    h = 8 + pisos * PISO;
  const flor = FLOR[c % FLOR.length],
    piezas: Pieza[] = [];
  let ultimo = 0;
  const pieza = (x: number, y: number, dibujar: (ctx: Lienzo) => void) =>
    piezas.push({ x, y, dibujar });
  const [luz, sombra, sol] = PARED[estilo],
    costado = lado > 0 ? sombra : sol;
  if (estilo === 'hongo') {
    const rx = w / 2,
      ry = rx * 0.34;
    const cilindro = (ctx: Lienzo, z0: number, z1: number, r: number, q: number, color: string) => {
      ctx.beginPath();
      ctx.moveTo(-r, -z1);
      ctx.lineTo(-r, -z0);
      ctx.ellipse(0, -z0, r, q, 0, Math.PI, 0, true);
      ctx.lineTo(r, -z1);
      ctx.ellipse(0, -z1, r, q, 0, 0, Math.PI, false);
      ctx.closePath();
      figura(ctx, color);
    };
    pieza(0, 0, (ctx) => {
      cilindro(ctx, -4, 6, rx + 9, ry + 5, '#c9b48f');
      ctx.beginPath();
      ctx.ellipse(0, -6, rx + 9, ry + 5, 0, 0, TAU);
      figura(ctx, '#e4d2ac');
    });
    for (let f = 0; f < pisos; f++) {
      ultimo = piezas.length;
      const z0 = 6 + f * PISO,
        z1 = z0 + PISO + 2;
      pieza(0, -z0 - PISO / 2, (ctx) => {
        cilindro(ctx, z0, z1, rx, ry, luz);
        ctx.save();
        ctx.clip();
        ctx.fillStyle = sombra;
        ctx.beginPath();
        ctx.moveTo(rx * 0.62, -z1);
        ctx.quadraticCurveTo(rx * 0.5, -z0, rx * 0.6, -z0 + ry);
        ctx.lineTo(rx + 4, -z0 + ry);
        ctx.lineTo(rx + 4, -z1);
        ctx.fill();
        ctx.fillStyle = sol;
        ctx.fillRect(-rx * 0.86, -z1, rx * 0.2, PISO + ry + 9);
        ctx.fillStyle = 'rgba(110, 60, 90, .16)';
        ctx.beginPath();
        ctx.ellipse(0, -z1 + 9, rx, ry + 4, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      });
      const cuantas = w > 150 ? 5 : 3;
      for (let k = 0; k < cuantas; k++) {
        const g = ((k - (cuantas - 1) / 2) / ((cuantas - 1) / 2)) * 0.98,
          esPuerta = !f && k === (cuantas - 1) / 2;
        pieza(Math.sin(g) * rx, -z0 - 27 + Math.cos(g) * ry, (ctx) => {
          ctx.save();
          ctx.translate(Math.sin(g) * rx, -z0 - 28 + Math.cos(g) * ry);
          ctx.scale(Math.cos(g) * 0.75 + 0.25, 1);
          if (esPuerta) {
            ctx.translate(0, 1);
            puerta(ctx, estilo);
          } else {
            ctx.translate(0, -2);
            ventana(ctx, estilo, flor);
          }
          ctx.restore();
        });
      }
      if (f)
        pieza(0, -z0, (ctx) => {
          for (const [a, color] of [
            [10, TINTA],
            [5.4, MADERA],
          ] as const)
            trazo(ctx, color, a, () => ctx.ellipse(0, -z0 + 1, rx + 2, ry + 1, 0, 0, Math.PI));
        });
    }
    const Rx = rx + 27,
      Ry = Rx * 0.33,
      T = 50 + w * 0.24,
      z = h - 6;
    pieza(w * 0.3, -h - T * 0.8, (ctx) => {
      caja(ctx, {
        x: w * 0.27,
        y: 0,
        z: h + T * 0.45,
        w: 17,
        d: 17,
        h: 40,
        lado,
        frente: '#c99a76',
        costado: '#97694f',
        techo: '#5b3f3d',
      });
    });
    pieza(0, -h - T * 0.4, (ctx) => {
      const gorro = (): void => {
        ctx.beginPath();
        ctx.moveTo(-Rx, -z);
        ctx.ellipse(0, -z, Rx, Ry, 0, Math.PI, 0, true);
        ctx.bezierCurveTo(Rx * 1.03, -z - T * 0.72, Rx * 0.56, -z - T * 1.22, 0, -z - T * 1.22);
        ctx.bezierCurveTo(-Rx * 0.56, -z - T * 1.22, -Rx * 1.03, -z - T * 0.72, -Rx, -z);
        ctx.closePath();
      };
      gorro();
      figura(ctx, '#bf4a35');
      ctx.save();
      ctx.clip();
      ctx.save();
      ctx.translate(-Rx * 0.09, -T * 0.11);
      ctx.scale(0.97, 0.97);
      gorro();
      ctx.fillStyle = '#dd6545';
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ee8a63';
      ctx.beginPath();
      ctx.ellipse(-Rx * 0.32, -z - T * 0.74, Rx * 0.46, T * 0.32, -0.32, 0, TAU);
      ctx.fill();
      for (const [x, y, r] of [
        [-0.62, 0.22, 12],
        [-0.2, 0.72, 14],
        [0.3, 0.42, 13],
        [0.68, 0.12, 9],
        [-0.2, 0.08, 10],
        [0.28, 0.98, 8],
        [0.12, -0.16, 9],
        [-0.86, -0.06, 7],
        [0.62, 0.62, 7],
      ]) {
        ctx.fillStyle = '#e9c7a8';
        ctx.beginPath();
        ctx.ellipse(
          x * Rx + 1.5,
          -z - y * T + 2,
          r * (1 - Math.abs(x) * 0.35),
          r * 0.72,
          x * 0.5,
          0,
          TAU,
        );
        ctx.fill();
        ctx.fillStyle = '#fff3df';
        ctx.beginPath();
        ctx.ellipse(x * Rx, -z - y * T, r * (1 - Math.abs(x) * 0.35), r * 0.72, x * 0.5, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      trazo(ctx, 'rgba(255, 214, 178, .75)', 3, () =>
        ctx.ellipse(0, -z - 4, Rx - 5, Ry - 2, 0, 0.5, Math.PI - 0.12),
      );
      gorro();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = TINTA;
      ctx.stroke();
    });
    return { piezas, ultimo };
  }
  pieza(0, 0, (ctx) =>
    caja(ctx, {
      w: w + 14,
      d: d + 14,
      z: -3,
      h: 11,
      lado,
      frente: '#c9b48f',
      costado: lado > 0 ? '#9c8871' : '#dccaa4',
      techo: '#e4d2ac',
    }),
  );
  const s = (lado * w) / 2;
  for (let f = 0; f < pisos; f++) {
    ultimo = piezas.length;
    const z0 = 8 + f * PISO,
      z1 = z0 + PISO;
    const mc = p(s, 0, z0 + PISO / 2);
    pieza(mc[0], mc[1], (ctx) => {
      cara(ctx, [p(s, -hd, z0), p(s, hd, z0), p(s, hd, z1), p(s, -hd, z1)], costado);
      cara(
        ctx,
        [p(s, -hd, z1 - 10), p(s, hd, z1 - 10), p(s, hd, z1), p(s, -hd, z1)],
        'rgba(80, 40, 90, .16)',
        0,
      );
      enElCostado(ctx, s, 0, z0 + PISO / 2 + 1, lado, () => {
        ctx.scale(1.15, 1);
        ventana(ctx, estilo, f || estilo === 'gema' ? null : flor);
      });
    });
    const n = Math.max(2, Math.round(w / 48)) | 1,
      cw = w / n,
      q = p(0, -hd, 0);
    for (let k = 0; k < n; k++) {
      const x = -w / 2 + cw * (k + 0.5) + q[0],
        y = q[1] - z0;
      pieza(x, y - PISO / 2, (ctx) => {
        ctx.fillStyle = luz;
        ctx.fillRect(x - cw / 2 - 0.4, y - PISO, cw + 0.8, PISO);
        ctx.fillStyle = 'rgba(110, 60, 90, .13)';
        ctx.fillRect(x - cw / 2 - 0.4, y - PISO, cw + 0.8, 11);
        trazo(ctx, TINTA, 2.6, () => {
          if (!k) {
            ctx.moveTo(x - cw / 2, y - PISO);
            ctx.lineTo(x - cw / 2, y);
          }
          if (k === n - 1) {
            ctx.moveTo(x + cw / 2, y - PISO);
            ctx.lineTo(x + cw / 2, y);
          }
          ctx.moveTo(x - cw / 2, y);
          ctx.lineTo(x + cw / 2, y);
        });
        ctx.save();
        ctx.translate(x, y - PISO / 2 + 0.5);
        if (!f && k === (n - 1) / 2) puerta(ctx, estilo);
        else {
          ctx.translate(0, -1);
          ventana(ctx, estilo, flor);
        }
        ctx.restore();
      });
    }
    if (f)
      pieza(q[0], q[1] - z0, (ctx) => {
        const e = 4;
        cara(
          ctx,
          [
            p(s + lado * e, -hd - e, z0 - 4),
            p(s + lado * e, hd, z0 - 4),
            p(s + lado * e, hd, z0 + 4),
            p(s + lado * e, -hd - e, z0 + 4),
          ],
          lado > 0 ? '#7c4e3c' : '#c08a5e',
          2.2,
        );
        const [x, y] = p(0, -hd - e, z0);
        ctx.beginPath();
        ctx.rect(x - w / 2 - e, y - 4, w + 2 * e, 8);
        figura(ctx, MADERA, 2.2);
      });
  }
  if (estilo === 'gema') {
    const T = 54 + w * 0.13,
      W = w / 2 + 15,
      D = hd + 13,
      z = h - 3;
    const r0 = (x: number, y: number) => p(x * W, y * D, z),
      r1 = (x: number, y: number) => p(x * W * 0.8, y * D * 0.8, z + T * 0.42),
      r2 = (x: number, y: number) => p(x * W * 0.42, y * D * 0.42, z + T);
    pieza(w * 0.3, -h - 40, (ctx) =>
      caja(ctx, {
        x: -lado * w * 0.28,
        y: hd * 0.55,
        z: h + 6,
        w: 18,
        d: 18,
        h: T - 2,
        lado,
        frente: '#c99a76',
        costado: '#97694f',
        techo: '#5b3f3d',
      }),
    );
    const l = lado,
      m0 = r0(l, 0),
      lit = l < 0;
    const facetas: [color: string, ...q: Linea][] = [
      [lit ? '#ff62b6' : '#b3025c', r0(l, -1), r1(l, -1), m0],
      [lit ? '#ff86ca' : '#c40866', r1(l, -1), r2(l, -1), r2(l, 1), m0],
      [lit ? '#ff74c0' : '#9c0152', r2(l, 1), r1(l, 1), m0],
      [lit ? '#ff9ad3' : '#87014a', r1(l, 1), r0(l, 1), m0],
      ['#d4026a', r0(-1, -1), r1(-1, -1), r0(-0.34, -1)],
      ['#f0167f', r1(-1, -1), r2(-1, -1), r0(-0.34, -1)],
      ['#f637a8', r2(-1, -1), r2(1, -1), r0(0.34, -1), r0(-0.34, -1)],
      ['#e90464', r2(1, -1), r1(1, -1), r0(0.34, -1)],
      ['#c5025f', r1(1, -1), r0(1, -1), r0(0.34, -1)],
      ['#ff8dcd', r2(-1, -1), r2(1, -1), r2(1, 1), r2(-1, 1)],
      ['#ffc4e6', r2(-1, -1), r2(0.2, -1), r2(-1, 1)],
    ];
    for (const [color, ...q] of facetas)
      pieza(
        q.reduce((a, b) => a + b[0], 0) / q.length,
        q.reduce((a, b) => a + b[1], 0) / q.length,
        (ctx) => {
          ctx.lineJoin = 'round';
          cara(ctx, q, color, 0);
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = color;
          ctx.stroke();
        },
      );
    piezas.push({
      x: 0,
      y: -h,
      quieta: true,
      dibujar: (ctx) => {
        const borde = [
            r0(-1, -1),
            r1(-1, -1),
            r2(-1, -1),
            r2(-1, 1),
            r2(1, 1),
            r1(1, 1),
            r0(1, 1),
            r0(1, -1),
          ],
          izq = [
            r0(1, -1),
            r1(1, -1),
            r2(1, -1),
            r2(1, 1),
            r2(-1, 1),
            r1(-1, 1),
            r0(-1, 1),
            r0(-1, -1),
          ];
        ctx.beginPath();
        for (const q of l > 0 ? borde : izq) ctx.lineTo(...q);
        ctx.closePath();
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = TINTA;
        ctx.stroke();
        trazo(ctx, 'rgba(255,255,255,.55)', 2, () => {
          ctx.moveTo(...r2(-0.92, -1));
          ctx.lineTo(...r2(0.9, -1));
        });
      },
    });
    return { piezas, ultimo };
  }
  pieza(0, -h - 6, (ctx) => {
    caja(ctx, {
      w: w + 8,
      d: d + 8,
      z: h - 2,
      h: 13,
      lado,
      frente: '#4fb39c',
      costado: lado > 0 ? '#2f7d74' : '#7fd3bd',
      techo: '#f6efdc',
    });
    cara(
      ctx,
      [
        p(-w / 2 + 4, -hd + 5, h + 11),
        p(w / 2 - 4, -hd + 5, h + 11),
        p(w / 2 - 4, hd - 5, h + 11),
        p(-w / 2 + 4, hd - 5, h + 11),
      ],
      '#8fbdb3',
      2,
    );
    cara(
      ctx,
      [
        p(-w / 2 + 6, -hd + 7, h + 9),
        p(w / 2 - 10, -hd + 7, h + 9),
        p(w / 2 - 14, hd - 14, h + 9),
        p(-w / 2 + 6, hd - 14, h + 9),
      ],
      '#b9dcd2',
      0,
    );
  });
  pieza(-w * 0.2, -h - 24, (ctx) => {
    caja(ctx, {
      x: lado * w * 0.27,
      y: hd * 0.35,
      z: h + 9,
      w: 18,
      d: 18,
      h: 40,
      lado,
      frente: '#c99a76',
      costado: '#97694f',
      techo: '#5b3f3d',
    });
    caja(ctx, {
      x: -lado * w * 0.2,
      y: hd * 0.1,
      z: h + 9,
      w: 34,
      d: 26,
      h: 12,
      lado,
      frente: '#d98a4e',
      costado: '#a35f36',
      techo: '#7a4a35',
    });
    for (let k = 0; k < 7; k++) {
      const [x, y] = p(
        -lado * w * 0.2 + (k - 3) * 5,
        hd * 0.1 + ((k % 3) - 1) * 8,
        h + 25 + (k % 2) * 4,
      );
      bola(ctx, x, y + 2, 5.4, TINTA);
      bola(ctx, x, y + 2, 4.2, k % 2 ? '#6bb785' : '#93d39c');
    }
  });
  const cuantas = Math.max(5, Math.round((w + 22) / 21)) | 1,
    tw = (w + 22) / cuantas;
  for (let k = 0; k < cuantas; k++) {
    const a = -(w + 22) / 2 + tw * k,
      b = a + tw,
      t = (v: number) => p(v * 0.93, -hd, h + 6),
      u = (v: number) => p(v, -hd - 24, h - 24);
    const m = u((a + b) / 2);
    pieza(m[0], m[1] - 14, (ctx) => {
      ctx.beginPath();
      ctx.moveTo(...t(a));
      ctx.lineTo(...t(b));
      ctx.lineTo(...u(b));
      ctx.arc(m[0], m[1], tw / 2, 0, Math.PI);
      ctx.closePath();
      figura(ctx, k % 2 ? '#fdf6ea' : '#4fb39c', 2.3);
    });
  }
  return { piezas, ultimo };
}

const ENTRE = 0.05,
  TARDA = 0.44;
/** How long the pieces under its last floor take: what stands already when one more is added. */
export const hastaElUltimoPiso = (casa: Modelo): number => piezasDe(casa).ultimo * ENTRE + TARDA;
export const loQueTarda = (casa: Modelo): number => piezasDe(casa).piezas.length * ENTRE + TARDA;
/** `edad` in seconds: it puts itself together from the ground up. `desde` leaves out what was standing already. */
export const dibujarCasa = (ctx: Lienzo, casa: Modelo, edad = Infinity): void => {
  piezasDe(casa).piezas.forEach(({ x, y, dibujar, quieta }, k) => {
    const t = limitar((edad - k * ENTRE) / TARDA, 0, 1);
    if (t <= 0) return;
    const falta = quieta ? 0 : 1 - salePasado(t),
      suya = hash(k, casa.c, 90) - 0.5;
    ctx.save();
    if (t < 1) {
      ctx.globalAlpha *= Math.min(1, t * 3);
      ctx.translate(x + suya * 190 * falta, y - 180 * falta);
      ctx.rotate(suya * 2.4 * falta);
      ctx.translate(-x, -y);
    }
    dibujar(ctx);
    ctx.restore();
  });
};
export const chimenea = ({ ancho: w, pisos, estilo, lado = 1 }: Medidas): Punto => {
  const h = 8 + pisos * PISO,
    hd = fondoDe(w) / 2,
    p = en(lado);
  return estilo === 'hongo'
    ? p(w * 0.27, 0, h + (50 + w * 0.24) * 0.45 + 42)
    : estilo === 'gema'
      ? p(-lado * w * 0.28, hd * 0.55, h + 54 + w * 0.13 + 6)
      : p(lado * w * 0.27, hd * 0.35, h + 51);
};
/** Its shadow on the ground, to the right, and how much it takes there. */
export const sombraDeCasa = ({ ancho: w, pisos, estilo, lado = 1 }: Medidas): Linea => {
  const d = fondoDe(w),
    p = en(lado),
    l = 34 + pisos * 24,
    a = -w / 2 - 7,
    b = w / 2 + 7,
    c = -d / 2 - 7,
    e = d / 2 + 7;
  if (estilo === 'hongo') {
    const r: Linea = [],
      rx = w / 2 + 14,
      ry = rx * 0.36;
    for (let k = 0; k <= 12; k++) {
      const g = Math.PI / 2 + (k / 12) * Math.PI;
      r.push([Math.cos(g) * rx, Math.sin(g) * ry]);
    }
    for (let k = 0; k <= 12; k++) {
      const g = -Math.PI / 2 + (k / 12) * Math.PI;
      r.push([Math.cos(g) * rx * 0.9 + l, Math.sin(g) * ry * 0.9 + l * 0.14]);
    }
    return r;
  }
  const v = (q: Punto): Punto => [q[0] + l, q[1] + l * 0.14];
  return [p(a, c, 0), p(b, c, 0), v(p(b, c, 0)), v(p(b, e, 0)), v(p(a, e, 0)), p(a, e, 0)];
};
export const altoDeCasa = ({ ancho: w, pisos, estilo }: Medidas): number =>
  8 + pisos * PISO + (estilo === 'taller' ? 62 : (50 + w * 0.24) * 1.25 + 14);
