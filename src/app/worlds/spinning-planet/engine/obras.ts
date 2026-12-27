/* The buildings that were already there, as bodies: the treasury, the market and the beacon. */
import { limitar } from '../../../drawings/azar';
import type { NombreDeObra } from './tipos';
import { TAU } from '../../../drawings/pincel';
import { luzDeAdentro } from './calle';
import { cartel, palo, partes, texto } from './piezas';
import { esfera, figura, silueta, torre } from './redondo';
import { dibujarRemache } from './remache';
import { bloque } from './solido';
import { toldo } from './toldo';
import type { V3 } from './vector';
import { disco, enTinta, type Volumen } from './volumen';

const HIERRO = '#a8602a',
  CAJON = '#dba263';

// --- The treasury ---------------------------------------------------------------------------------------
/** The iron straps that go around its body: [where it looks, from where, along, down, how long]. */
const zunchos = (x: number): readonly (readonly [V3, V3, V3, V3, number])[] => [
  [[0, 0, 1], [x, 161, 42], [1, 0, 0], [0, -1, 0], 126],
  [[0, 1, 0], [x, 161, -42], [1, 0, 0], [0, 0, 1], 84],
  [[0, 0, -1], [x, 161, -42], [1, 0, 0], [0, -1, 0], 126],
];
function cofre(v: Volumen): void {
  const { ctx, noche } = v.f;
  v.caja([0, 35, 0], [134, 126, 84], '#f2ab41');
  for (const x of [-50, 50])
    for (const [n, o, dx, dy, h] of zunchos(x)) {
      if (v.hondo(...n) < 0.03) continue;
      v.enPared(o, dx, dy);
      ctx.beginPath();
      ctx.rect(-7, 0, 14, h);
      enTinta(ctx, v.cara(HIERRO, ...n), 2.4);
      for (let q = 14; q < h; q += 32) {
        disco(ctx, 0, q, 2.6);
        v.rellenar(v.deNoche('#f7dfa6'));
      }
    }
  if (v.hondo(0, 0, 1) > 0.03) {
    v.enPared([0, 98, 42.5], [1, 0, 0], [0, -1, 0]);
    disco(ctx, 0, 0, 37);
    enTinta(ctx, v.tono('#fff8e6', noche * 0.4), 3);
    texto(ctx, '32', 0, 2, 40);
  }
  for (const sx of [1, -1]) {
    if (v.hondo(sx, 0, 0) <= 0.05) continue;
    v.enPared([sx * 67.5, 98, 0], [0, 0, -sx], [0, -1, 0]);
    disco(ctx, 0, 0, 22);
    enTinta(ctx, v.cara('#ffd98a', sx, 0, 0));
    disco(ctx, 0, 0, 9);
    enTinta(ctx, v.cara(HIERRO, sx, 0, 0), 2.2);
  }
  v.recto();
}
/** The heap of light that comes out of its lid. */
function monton(v: Volumen): void {
  const { f, X, Y } = v,
    { ox, oy } = f,
    [x, y] = [X(-34, 161, 0), Y(-34, 161, 0)];
  f.ox = x;
  f.oy = y;
  v.deCanto();
  silueta(
    v,
    [
      [21, 0],
      [18, 8],
      [16, 17],
      [10, 25],
      [0, 28],
    ],
    10,
  );
  figura(v, v.deNoche('#ffe08a'));
  v.recto();
  f.ox = ox;
  f.oy = oy;
}
function tolva(v: Volumen): void {
  v.pintar(
    v.guardar('tolva', () => bloque([30, 161, 0], [34, 32, 26], 70, 54)),
    '#b9a4e8',
    { dentro: v.f.ancho * 0.8 },
  );
  if (v.f.uz <= 0.05) return;
  v.poligono([
    [2, 193, -20],
    [58, 193, -20],
    [58, 193, 20],
    [2, 193, 20],
  ]);
  v.rellenar(v.deNoche('#5a4688'));
}
function palanca(v: Volumen): void {
  v.vara(
    [
      [68, 92, 0],
      [92, 98, 0],
      [94, 128, 0],
    ],
    6,
    '#cdbcf2',
    5 * v.f.s,
  );
  esfera(v, [94, 134, 0], 11, '#ff7a68', '#ffc9bd');
}
function cuenta(v: Volumen): void {
  palo(v, -122, 34, [0, 60]);
  cartel(v, [-122, 82, 34], 66, 50, '#dff0ee', (c) => texto(c, '32', 0, 1, 27));
}
function tesoreria(v: Volumen): void {
  v.caja([0, -8, 0], [196, 24, 132], '#c3ad82');
  v.caja([0, 16, 0], [164, 19, 104], '#dccaa2');
  partes(v, [
    [-104, 60, 34, cuenta],
    [0, 96, 0, cofre],
    [-34, 172, 0, monton],
    [30, 178, 0, tolva],
    [86, 106, 0, palanca],
  ]);
}

// --- The market -----------------------------------------------------------------------------------------
function mostrador(v: Volumen): void {
  const { ctx } = v.f;
  v.caja([0, 3, 26], [210, 62, 34], '#c98d4e');
  for (const s of [1, -1]) {
    if (v.hondo(0, 0, s) <= 0.03) continue;
    v.enPared([0, 65, 26 + s * 17.4], [s, 0, 0], [0, -1, 0]);
    ctx.beginPath();
    for (const y of [20, 40]) {
      ctx.moveTo(-104, y);
      ctx.lineTo(104, y);
    }
    v.tinta(2.4, 'rgba(80, 44, 30, 0.55)');
  }
  v.recto();
}
function cajaRoja(v: Volumen): void {
  const { ctx } = v.f;
  v.caja([-46, 65, 26], [32, 32, 20], '#f05a4a');
  if (v.hondo(0, 0, 1) <= 0.04) return;
  v.enPared([-46, 81, 36.4], [1, 0, 0], [0, -1, 0]);
  ctx.beginPath();
  ctx.moveTo(-9, -9);
  ctx.lineTo(9, 9);
  ctx.moveTo(9, -9);
  ctx.lineTo(-9, 9);
  v.tinta(3);
  v.recto();
}
function cajones(v: Volumen): void {
  v.caja([-60, 3, -22], [44, 34, 34], CAJON);
  v.caja([-8, 3, -26], [36, 28, 28], '#c9b6ea');
}
function letrero(v: Volumen): void {
  palo(v, -36, 0, [190, 204]);
  palo(v, 36, 0, [190, 204]);
  cartel(v, [0, 228, 0], 126, 52, '#2e2838', (c) => {
    for (const [x, r, color] of [
      [-34, 14, '#f2ab41'],
      [-34, 9, '#ffe08a'],
      [38, 10, '#6fe0b4'],
    ] as const) {
      disco(c, x, 0, r);
      c.fillStyle = color;
      c.fill();
    }
    texto(c, '4', 2, 2, 30, '#fff6e6');
  });
}
function flechas(v: Volumen): void {
  palo(v, 146, 40, [0, 118]);
  cartel(v, [142, 104, 44], 52, 24, '#ffd27a', (c) => texto(c, 'A', 0, 1, 17));
  cartel(v, [152, 72, 44], 52, 24, '#cbbaf0', (c) => texto(c, 'B', 0, 1, 17));
}
const POSTES = [
  [-100, -44],
  [100, -44],
  [-100, 44],
  [100, 44],
] as const;
function mercado(v: Volumen): void {
  v.caja([0, -6, 0], [236, 9, 128], '#d8c39a');
  partes(v, [
    ...POSTES.map(([x, z]) => [x, 70, z, () => palo(v, x, z, [0, 150], 9)] as const),
    [0, 30, 26, mostrador],
    [-46, 80, 26, cajaRoja],
    [32, 80, 26, () => v.caja([32, 65, 26], [40, 34, 24], CAJON)],
    [0, 20, -20, cajones],
    [0, 168, 0, () => toldo(v, { W: 238, D: 130, W1: 150, D1: 34, y: 146, T: 44 })],
    [0, 215, 0, letrero],
    [146, 60, 40, flechas],
  ]);
}

// --- The beacon -----------------------------------------------------------------------------------------
/** Its two beams, at night. Half of the time each one is behind it. */
function haces(v: Volumen, t: number, delante: boolean): void {
  const { f, X, Y } = v,
    { ctx } = f,
    alfa = limitar((f.noche - 0.2) * 1.4, 0, 1);
  if (alfa <= 0) return;
  for (const giro of [t * 0.5, t * 0.5 + Math.PI]) {
    const s = Math.sin(giro) * 320,
      c = Math.cos(giro) * 320;
    if (v.hondo(s, 0, c) > 0 !== delante) continue;
    const x = X(0, 148, 0),
      y = Y(0, 148, 0),
      dx = X(s, 148, c) - x,
      dy = Y(s, 148, c) - y,
      l = Math.hypot(dx, dy) || 1,
      w = 42 * f.s,
      nx = (-dy / l) * w,
      ny = (dx / l) * w;
    for (const [q, o] of [
      [1, 0.13],
      [0.5, 0.17],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx + nx * q, y + dy + ny * q);
      ctx.quadraticCurveTo(x + dx * 1.08, y + dy * 1.08, x + dx - nx * q, y + dy - ny * q);
      ctx.closePath();
      v.rellenar(`rgba(255, 226, 150, ${(alfa * o).toFixed(3)})`);
    }
  }
}
const CUERPO = [
    [34, 9],
    [31, 42],
    [28, 76],
    [25, 112],
  ] as const,
  FRANJAS = ['#cbbaf0', '#fdf3e2', '#cbbaf0'],
  /** [how far around, how high]. */
  OJOS_DE_BUEY = [
    [2.2, 60],
    [4.1, 88],
    [1.1, 92],
  ];
function baliza(v: Volumen, t: number): void {
  const { f } = v,
    { ctx } = f;
  haces(v, t, false);
  v.deCanto();
  torre(v, [50, -8], [48, 9], '#c9b48f');
  FRANJAS.forEach((color, i) => torre(v, CUERPO[i], CUERPO[i + 1], color));
  torre(v, [36, 110], [36, 122], '#8a5a3c', '#b98a6a');
  silueta(
    v,
    [
      [24, 122],
      [24, 142],
      [21, 156],
      [13, 166],
      [0, 170],
    ],
    12,
  );
  figura(v, f.noche > 0.12 ? '#ff6a55' : v.tono('#ff5a4a', 0));
  ctx.beginPath();
  ctx.ellipse(f.lx * 11, -146 * f.len - 6 * f.k, 5, 11 * Math.max(f.len, 0.5), 0.4, 0, TAU);
  v.rellenar('#ffc4b8');
  if (v.hondo(0, 0, 1) > 0.05) {
    v.enPared([0, 9, 33.5], [1, 0, 0], [0, -1, 0]);
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-10, -20);
    ctx.arc(0, -20, 10, Math.PI, 0);
    ctx.lineTo(10, 0);
    ctx.closePath();
    enTinta(ctx, v.deNoche('#5b4a7a'));
  }
  for (const [a, y] of OJOS_DE_BUEY) {
    const sx = Math.sin(a),
      cz = Math.cos(a);
    if (v.hondo(sx, 0, cz) <= 0.1) continue;
    v.enPared([sx * 29, y, cz * 29], [cz, 0, -sx], [0, -1, 0]);
    disco(ctx, 0, 0, 7);
    enTinta(ctx, luzDeAdentro(v), 2.4);
  }
  v.recto();
  haces(v, t, true);
}

export const DIBUJO_DE_OBRA: Readonly<Record<NombreDeObra, (v: Volumen, t: number) => void>> = {
  tesoreria,
  mercado,
  baliza,
  remache: dibujarRemache,
};
