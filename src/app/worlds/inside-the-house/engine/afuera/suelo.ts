/* The ground of the planet: its hills, the paths from door to door, a square and a pond. */
import { azar } from '../../../../drawings/azar';
import { TAU } from '../../../../drawings/pincel';
import { xDeLaPuerta } from '../casa';
import type { Casa, Lienzo, NombreDeCasa, Punto } from '../tipos';
import { elipse, florcita, linea, pintar, traza } from '../trazos';
import { R, SITIOS, enElPlaneta } from './planeta';

/** How far down each hill begins, its shape, its color and the light on its edge. */
const LOMAS = [
  [58, 1, '#a2cb96', '#c3dea0'],
  [168, 4, '#94c491', '#b2d69a'],
  [402, 2.4, '#7eb489', '#9acb93'],
  [600, 5, '#669c86', '#7db28c'],
  [830, 0.4, '#4f7c84', '#649389'],
  [1080, 3, '#3d5a7a', '#4d6f80'],
] as const;

export function pintarSuelo(ctx: Lienzo, casas: readonly Casa[]): void {
  const disco = (r: number, tinta: number): void => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.lineWidth = tinta;
  };
  disco(R, 6);
  pintar(ctx, '#a9c8a4', 6);
  disco(R - 9, 13);
  ctx.strokeStyle = '#fbf0ae';
  ctx.stroke();
  for (const [baja, k, color, orilla] of LOMAS) pintarLoma(ctx, baja, k, color, orilla);
  for (let k = 0; k < 46; k++) {
    const giro = (azar(k * 5.9) - 0.5) * 1.6,
      [x, y] = enElPlaneta(giro, 90 + azar(k * 2.2) * 420),
      color = k % 2 ? 'rgba(215,228,160,.2)' : 'rgba(62,104,110,.16)';
    elipse(ctx, x, y, 50 + azar(k) * 90, 9 + azar(k * 3) * 12, color, 0, giro);
  }
  pintarSendas(ctx, casas);
  pintarPlaza(ctx);
  pintarLaguna(ctx);
}
function pintarLoma(ctx: Lienzo, baja: number, k: number, color: string, orilla: string): void {
  const pts: Punto[] = [];
  for (let g = -1.25; g <= 1.2501; g += 0.03)
    pts.push(enElPlaneta(g, baja + Math.sin(g * 9 + k) * 13 + Math.sin(g * 23 + k * 2) * 6));
  traza(ctx, [...pts, [R, 400], [-R, 400]]);
  pintar(ctx, color);
  linea(ctx, orilla, 5, ...pts);
}

/** Each path is a list of turns and how far down. */
type Senda = readonly (readonly [giro: number, baja: number])[];
const EN_LA_PLAZA = 300;
function pintarSendas(ctx: Lienzo, casas: readonly Casa[]): void {
  const puerta = (id: NombreDeCasa): readonly [number, number] => {
    const casa = casas.find((c) => c.id === id)!,
      { giro, baja } = SITIOS[id];
    return [giro + xDeLaPuerta(casa) / R, baja];
  };
  const [g, gb] = puerta('gema'),
    [h, hb] = puerta('hongo'),
    [t, tb] = puerta('taller');
  // prettier-ignore
  const sendas: readonly (readonly [Senda, number])[] = [
    [[[h, hb + 6], [h + 0.002, 190], [h + 0.03, 246], [-0.2, 262], [-0.1, 246], [g - 0.03, 262], [g, EN_LA_PLAZA]], 40],
    [[[t, tb + 6], [t - 0.004, 180], [t - 0.03, 236], [0.22, 252], [0.12, 244], [g + 0.03, 260], [g, EN_LA_PLAZA]], 40],
    [[[g, gb + 4], [g + 0.002, 200], [g, EN_LA_PLAZA]], 52],
    [[[g, EN_LA_PLAZA], [g - 0.02, 380], [g - 0.075, 470], [g - 0.06, 600], [g + 0.01, 760], [g + 0.02, 900]], 62],
  ];
  for (const [senda, ancho] of sendas) pintarSenda(ctx, senda, ancho);
}
function pintarSenda(ctx: Lienzo, senda: Senda, ancho: number): void {
  const p = senda.map(([g, b]) => enElPlaneta(g, b));
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [w, color] of [
    [ancho + 12, '#8d9f7c'],
    [ancho, '#e3cda0'],
    [ancho * 0.5, '#efdcb4'],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(...p[0]);
    for (let k = 1; k < p.length - 1; k++) {
      const [ax, ay] = p[k],
        [bx, by] = p[k + 1];
      ctx.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
    }
    ctx.lineTo(...p[p.length - 1]);
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}
/** A round square where the paths meet. */
function pintarPlaza(ctx: Lienzo): void {
  const [px, py] = enElPlaneta(0, 292);
  for (const [rx, ry, color] of [
    [150, 40, '#8d9f7c'],
    [143, 36, '#e3cda0'],
    [120, 29, '#efdcb4'],
    [70, 16.5, '#dcc496'],
    [60, 13.5, '#efdcb4'],
  ] as const)
    elipse(ctx, px, py, rx, ry, color);
  for (let k = 0; k < 22; k++) {
    const c = Math.cos((k / 22) * TAU),
      s = Math.sin((k / 22) * TAU);
    linea(ctx, 'rgba(140,110,90,.4)', 2.4, [px + c * 72, py + s * 17], [px + c * 118, py + s * 28.5]); // prettier-ignore
  }
  for (let k = 0; k < 40; k++) {
    const [x, y] = enElPlaneta(-0.3 + azar(k * 4.4) * 0.6, 246 + azar(k) * 16);
    elipse(ctx, x, y, 5 + azar(k * 2) * 4, 2.6, 'rgba(160,126,96,.45)');
  }
}
function pintarLaguna(ctx: Lienzo): void {
  const giro = 0.17,
    [x, y] = enElPlaneta(giro, 368);
  /** The water leans with the ground. */
  const en = (dx: number, dy: number): Punto => [x + dx, y + dy + dx * giro];
  for (const [rx, ry, color, baja] of [
    [172, 50, '#8d9f7c', 0],
    [164, 46, '#e9d5a6', 0],
    [150, 39, '#3f8fa6', 0],
    [146, 35, '#5bb3c0', 4],
    [120, 24, '#77c8cc', 4],
  ] as const)
    elipse(ctx, x, y + baja, rx, ry, color, 0, giro);
  for (const [dx, dy, w] of [
    [-70, -8, 40],
    [20, 6, 56],
    [-20, 16, 30],
    [70, -6, 24],
  ])
    linea(ctx, 'rgba(255,240,214,.75)', 3, en(dx, dy), en(dx + w, dy));
  for (const [dx, dy] of [
    [-96, 10],
    [-60, 20],
    [88, 14],
  ]) {
    const [a, b] = en(dx, dy);
    elipse(ctx, a, b, 17, 6, '#5fae84', 2.2);
    florcita(ctx, a + 3, b - 6, 4.5, '#f9b9cf');
  }
}
/** The side of the planet that looks at us is in the shade: it goes to the color of the night. */
export function pintarSombraDelPlaneta(ctx: Lienzo): void {
  const g = ctx.createRadialGradient(-300, -260, R * 0.62, -120, -100, R);
  g.addColorStop(0, 'rgba(34,26,84,.6)');
  g.addColorStop(0.5, 'rgba(44,32,92,.22)');
  g.addColorStop(0.8, 'rgba(60,40,100,.05)');
  g.addColorStop(1, 'rgba(60,40,100,0)');
  ctx.beginPath();
  ctx.arc(0, 0, R - 2, 0, TAU);
  ctx.fillStyle = g;
  ctx.fill();
}
