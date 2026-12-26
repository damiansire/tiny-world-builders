/*
 * The ship of the captain from any side. Its hull is a turned shape, so each view is worked out and not drawn:
 * a profile that goes around an axis, looked at from a little above.
 */
import { TAU, TINTA, bola, figura, poligono, type Lienzo } from './pincel';

type Punto = readonly [x: number, y: number];
/** Along the hull, from the back, how wide it is. */
const PERFIL_BASE: readonly Punto[] = [
  [-58, 13],
  [-54, 20],
  [-47, 25.5],
  [-36, 29],
  [-22, 31],
  [-6, 31.3],
  [10, 30.6],
  [24, 28.4],
  [36, 24.6],
  [47, 18.6],
  [56, 11.5],
  [62, 5.4],
  [65.5, 0.4],
];
/** Twice as many slices: with fewer, the light on it looks like steps. */
const PERFIL = PERFIL_BASE.flatMap(([x, r], i, q): Punto[] => {
  const b = q[i + 1];
  return b
    ? [
        [x, r],
        [(x + b[0]) / 2, ((r + b[1]) / 2) * 1.012],
      ]
    : [[x, r]];
});
/** Around the hull, from its top. The orange stripe is one of these slices. */
const RONDA = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.42, 1.66, 1.84, 2.02, 2.3, 2.6, 2.9]
  .flatMap((a) => [a, TAU - a])
  .concat(Math.PI)
  .sort((a, b) => a - b);
const LADOS = 26,
  NARANJA = '#eb9b3c',
  /** How much it is seen from above. */
  DESDE_ARRIBA = 0.44;

/** How much it takes: left, top, right and bottom of its middle. */
export const CAJA_DEL_CAPITAN = [-88, -96, 88, 66] as const;

/** `giro` in degrees: at 0 it is seen from behind, and at 90 it faces right. */
export function dibujarCapitan(ctx: Lienzo, giro: number): void {
  const s = Math.sin((giro * Math.PI) / 180),
    k = Math.cos((giro * Math.PI) / 180),
    cp = Math.cos(DESDE_ARRIBA),
    sp = Math.sin(DESDE_ARRIBA);
  /** Along the ship, up and to its side. */
  const v = (x: number, y: number, z: number): Punto => [
      x * s + z * k,
      -y * cp - (x * k - z * s) * sp,
    ],
    enCasco = (x: number, r: number, a: number) => v(x, r * Math.cos(a), r * Math.sin(a)),
    /** How much that side of the hull faces us. */
    deFrente = (a: number) => Math.cos(a) * sp + Math.sin(a) * s * cp,
    corona = (x: number, r: number) =>
      Array.from({ length: 22 }, (_, i) => enCasco(x, r, (i / 22) * TAU));

  function aleta(a: number, color: string): void {
    const q = ALETA.map(([x, r]) => enCasco(x, r, a));
    // Seen from its edge it would be a line.
    if (a && Math.abs(areaDe(q)) < 420) return;
    poligono(ctx, q);
    figura(ctx, color, 2.4);
  }
  function tobera(): void {
    for (const [x, r, color] of [
      [-58, 14, '#4a3d58'],
      [-64, 15.5, '#4a3d58'],
      [-70, 16.5, '#5d4d70'],
    ] as const) {
      poligono(ctx, corona(x, r));
      figura(ctx, color, 2.4);
    }
    if (k <= 0.05) return;
    for (const [r, color] of [
      [12, TINTA],
      [8.6, '#ff9a3c'],
      [4.8, '#ffe7a8'],
    ] as const) {
      poligono(ctx, corona(-70, r));
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  function casco(): void {
    ctx.beginPath();
    for (const [x, r] of PERFIL) {
      for (let i = 0; i < LADOS; i++) {
        const p = enCasco(x, r, (i / LADOS) * TAU);
        if (i) ctx.lineTo(...p);
        else ctx.moveTo(...p);
      }
      ctx.closePath();
    }
    for (let j = 0; j < PERFIL.length - 1; j++)
      for (let i = 0; i < LADOS; i++)
        cara(ctx, [
          enCasco(...PERFIL[j], (i / LADOS) * TAU),
          enCasco(...PERFIL[j], ((i + 1) / LADOS) * TAU),
          enCasco(...PERFIL[j + 1], ((i + 1) / LADOS) * TAU),
          enCasco(...PERFIL[j + 1], (i / LADOS) * TAU),
        ]);
    ctx.lineWidth = 5;
    ctx.strokeStyle = TINTA;
    ctx.lineJoin = 'round';
    ctx.stroke();
    for (const [color, caras] of iluminar()) {
      ctx.beginPath();
      for (const f of caras) cara(ctx, f);
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.lineWidth = 0.9;
      ctx.fill();
      ctx.stroke();
    }
    for (const l of [1, -1]) if (deFrente(l * 1.88) >= 0.12) ventanas(l);
  }
  /** The faces of the hull that are seen, by color. */
  function iluminar(): Map<string, Punto[][]> {
    const tonos = new Map<string, Punto[][]>();
    for (let j = 0; j < PERFIL.length - 1; j++)
      for (let i = 0; i < RONDA.length - 1; i++) {
        const [x0, r0] = PERFIL[j],
          [x1, r1] = PERFIL[j + 1],
          a = RONDA[i],
          b = RONDA[i + 1],
          m = (a + b) / 2,
          nx = (r0 - r1) / Math.hypot(x1 - x0, r1 - r0),
          nr = Math.sqrt(1 - nx * nx);
        if (nr * deFrente(m) - nx * k * cp < -0.12) continue;
        const lado = m > Math.PI ? TAU - m : m,
          luz = nr * Math.cos(m) * 0.75 - (nx * s + nr * Math.sin(m) * k) * 0.5,
          color =
            lado > 1.42 && lado < 1.66
              ? NARANJA
              : lado > 2.02
                ? '#8f82a2'
                : luz > 0.62
                  ? '#fffaf0'
                  : luz > 0.12
                    ? '#e9e0e2'
                    : '#c5b9ca',
          f = [enCasco(x0, r0, a), enCasco(x0, r0, b), enCasco(x1, r1, b), enCasco(x1, r1, a)],
          ya = tonos.get(color);
        if (ya) ya.push(f);
        else tonos.set(color, [f]);
      }
    return tonos;
  }
  /** Two round ones and a star, on the side `l`. */
  function ventanas(l: number): void {
    const a = l * 1.88;
    for (const x of [-34, -18]) {
      poligono(
        ctx,
        Array.from({ length: 14 }, (_, i) => {
          const t = (i / 14) * TAU;
          return enCasco(x + Math.cos(t) * 4.4, 30, a + (Math.sin(t) * 4.4) / 30);
        }),
      );
      figura(ctx, '#ffd68a', 1.6);
    }
    poligono(
      ctx,
      Array.from({ length: 10 }, (_, i) => {
        const t = (i / 10) * TAU - 1.57,
          r = i % 2 ? 3.2 : 7;
        return enCasco(1 + Math.cos(t) * r, 30.6, a + (Math.sin(t) * r * l) / 30);
      }),
    );
    figura(ctx, NARANJA, 1.4);
  }
  function cupula(): void {
    const [x, y] = v(25, 21, 0),
      rx = 17 + 8 * Math.abs(s),
      ry = 17;
    const elipse = (dx: number, dy: number, a: number, b: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x + dx, y + dy, a, b, 0, 0, TAU);
      ctx.fill();
    };
    ctx.save();
    if (k > 0.3) {
      // The hull is in front of its lower half.
      ctx.beginPath();
      ctx.rect(-90, -100, 180, 100 + y + ry * (1 - 0.75 * k));
      ctx.clip();
    }
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    figura(ctx, '#7aa3d6', 2.6);
    ctx.save();
    ctx.clip();
    elipse(3, 9, rx, ry * 0.8, '#4a62a4');
    elipse(-2, -11, rx * 0.95, ry * 0.62, '#a9cdf0');
    if (k > -0.2 && Math.abs(s) < 0.62) {
      // The captain, from behind.
      elipse(0, 8, 9, 14, '#3a3358');
      ctx.fillStyle = NARANJA;
      ctx.beginPath();
      ctx.ellipse(x, y - 3, 9.5, 4.4, 0, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();
    if (k < 0.62)
      for (const [dx, r] of [
        [-7, 5.4],
        [8, 6.9],
      ])
        ojo(x + s * 7 + dx * Math.max(0.45, 1 - Math.abs(s) * 0.12), y - 1.5, r);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 0.76, ry * 0.76, 0, 3.7, 4.9);
    ctx.stroke();
    ctx.restore();
  }
  function ojo(x: number, y: number, r: number): void {
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.92, r, 0, 0, TAU);
    figura(ctx, '#fffaf2', 1.8);
    bola(ctx, x + s * 1.4, y + 0.4, r * 0.54, TINTA);
    bola(ctx, x + s * 1.4 - 1.2, y - 1.2, r * 0.2, '#fff');
    ctx.strokeStyle = TINTA;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.9, y - r - 2);
    ctx.quadraticCurveTo(x, y - r - 4, x + r * 0.9, y - r - 2);
    ctx.stroke();
  }
  /** With its little flag. */
  function antena(): void {
    const [x, y] = v(-6, 30, 0),
      a = x - s * 2,
      b = y - 33,
      d = Math.abs(s) < 0.35 ? 0.75 : 1;
    for (const [color, ancho] of [
      [TINTA, 5],
      ['#f6f1e8', 2.4],
    ] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = ancho;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x - 2, y - 16, a, b);
      ctx.stroke();
    }
    poligono(ctx, [
      [a + 1, b + 1],
      [a + 24 * d, b + 7],
      [a + 1, b + 13],
    ]);
    figura(ctx, NARANJA, 2);
    ctx.beginPath();
    ctx.arc(a, b, 4.8, 0, TAU);
    figura(ctx, '#ffd27a', 2);
  }

  // From the far side to the near one. The near fin, from the side, would be under the ship.
  const [lejana, cercana] = [2.12, TAU - 2.12].sort((a, b) => (Math.sin(a) - Math.sin(b)) * s),
    dorsal = () => aleta(0, '#cfc5cf'),
    cerca = () => {
      if (Math.abs(s) < 0.7) aleta(cercana, '#7f6f92');
    };
  ctx.save();
  ctx.lineCap = 'round';
  aleta(lejana, '#7f6f92');
  for (const parte of k > 0
    ? [casco, cupula, antena, dorsal, tobera, cerca]
    : [tobera, casco, dorsal, antena, cerca, cupula])
    parte();
  ctx.restore();
}

const ALETA: readonly Punto[] = [
  [-24, 27],
  [-42, 47],
  [-64, 60],
  [-58, 38],
  [-47, 22],
];
function areaDe(q: readonly Punto[]): number {
  return q.reduce((area, [x, y], i) => {
    const [z, w] = q[(i + 1) % q.length];
    return area + x * w - z * y;
  }, 0);
}
/** Adds a face to the open path. All of them turn the same way: two that overlap do not make a hole. */
function cara(ctx: Lienzo, q: readonly Punto[]): void {
  const [a, b, c, d] = areaDe(q) < 0 ? [q[0], q[3], q[2], q[1]] : q;
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.lineTo(...c);
  ctx.lineTo(...d);
  ctx.closePath();
}
