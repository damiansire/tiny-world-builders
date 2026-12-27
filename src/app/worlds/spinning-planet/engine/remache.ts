/* Remache lies along x and looks to the left: a capsule with a face at one end and a tail at the other. */
import { TAU, TINTA } from '../../../drawings/pincel';
import { esfera } from './redondo';
import { solido } from './solido';
import { cruz, norma, type V3 } from './vector';
import { partes } from './piezas';
import { disco, enTinta, type Volumen } from './volumen';

/** Its radius, half of its length, and how high its middle is. */
const GRUESO = 38,
  L = 72,
  ALTO = 44;

/** A place on its body, `an` around it from the front. */
const enCuerpo = (x: number, an: number): V3 => [
  x,
  ALTO + GRUESO * Math.sin(an),
  GRUESO * Math.cos(an),
];

function cola(v: Volumen): void {
  const cuadro = (x: number, e: number): V3[] => [
    [x, ALTO - e, -e],
    [x, ALTO + e, -e],
    [x, ALTO + e, e],
    [x, ALTO - e, e],
  ];
  const caras = [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [1, 2, 6, 5],
    [2, 3, 7, 6],
    [3, 0, 4, 7],
  ];
  v.pintar(
    v.guardar('cola', () => solido([...cuadro(L + 22, 10), ...cuadro(L + 56, 25)], caras)),
    '#5a4a72',
    { dentro: v.f.ancho * 0.7 },
  );
}

function capsula(v: Volumen, r: number, dx: number, dy: number): void {
  const { ctx } = v.f,
    [ax, ay] = [v.X(-L, ALTO, 0), v.Y(-L, ALTO, 0)],
    [bx, by] = [v.X(L, ALTO, 0), v.Y(L, ALTO, 0)],
    an = Math.atan2(by - ay, bx - ax);
  ctx.beginPath();
  ctx.arc(ax + dx, ay + dy, r, an + Math.PI / 2, an - Math.PI / 2);
  ctx.arc(bx + dx, by + dy, r, an - Math.PI / 2, an + Math.PI / 2);
  ctx.closePath();
}
/** A place on its body, and where the body looks there. */
type EnElCuerpo = readonly [V3, V3];
/** A line on its body: only the part that looks at us. */
function linea(v: Volumen, pts: readonly EnElCuerpo[], ancho: number, color: string): void {
  const { ctx } = v.f;
  let seguida = false;
  ctx.beginPath();
  for (const [p, n] of pts) {
    const seVe = v.hondo(...n) >= 0.02;
    if (seVe && seguida) ctx.lineTo(v.X(...p), v.Y(...p));
    else if (seVe) ctx.moveTo(v.X(...p), v.Y(...p));
    seguida = seVe;
  }
  v.tinta(ancho, v.deNoche(color));
}
const FRANJA = [-L - 8, -L, -30, 0, 30, L, L + 8];
function cuerpo(v: Volumen): void {
  const { f, X, Y } = v,
    { ctx } = f,
    q = GRUESO * f.s;
  capsula(v, q, 0, 0);
  v.tinta();
  v.rellenar(v.deNoche('#a9662c'));
  capsula(v, q * 0.8, -q * 0.12, -q * 0.17);
  v.rellenar(v.deNoche('#e0a04a'));
  capsula(v, q * 0.3, -q * 0.3, -q * 0.46);
  v.rellenar(v.deNoche('#f6cb7c'));

  for (const s of [1, -1]) {
    const an = s > 0 ? -0.05 : Math.PI + 0.05,
      pts = FRANJA.map((x): EnElCuerpo => [enCuerpo(x, an), [0, 0, s]]);
    linea(v, pts, 10 * f.s, '#4fa897');
  }
  for (const x of [-26, 34]) {
    const costura = Array.from({ length: 25 }, (_, i): EnElCuerpo => {
      const an = (i / 24) * TAU;
      return [enCuerpo(x, an), [0, Math.sin(an), Math.cos(an)]];
    });
    linea(v, costura, f.ancho * 0.8, '#6e3f22');
    costura.forEach(([p, n], i) => {
      if (i % 2 || i === 24 || v.hondo(...n) <= 0.1) return;
      disco(ctx, X(...p), Y(...p), 2.6 * f.s);
      v.rellenar(v.deNoche('#f7dfa6'));
    });
  }
  if (v.hondo(0, 0.35, 1) <= 0.05) return;
  v.enPared(enCuerpo(62, 0.35), [1, 0, 0], [0, -0.94, 0.34]);
  ctx.beginPath();
  ctx.roundRect(-13, -10, 26, 20, 3);
  enTinta(ctx, v.deNoche('#a9b6b5'), 2.2);
  v.recto();
}

const CABEZA: V3 = [-60, ALTO + 24, 0];
/** Its eyes look ahead and a little up, and turn with it. */
function cabeza(v: Volumen, t: number): void {
  const { ctx } = v.f,
    guino = (t + 1) % 5.3 < 0.14;
  esfera(v, CABEZA, 28, '#8fb3ba', '#eef8f8');
  for (const lado of [-11, 11]) {
    const n = norma([-0.86, 0.34, lado / 26]);
    if (v.hondo(...n) < 0.12) continue;
    const dx = norma(cruz([0, 1, 0], n)),
      ojo: V3 = [CABEZA[0] + n[0] * 27.5, CABEZA[1] + n[1] * 27.5, n[2] * 27.5];
    v.enPared(ojo, dx, cruz(dx, n));
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 8, 0, 0, TAU);
    enTinta(ctx, '#fffaf2', 1.8);
    ctx.beginPath();
    ctx.ellipse(0, 1, 3.8, guino ? 0.6 : 4, 0, 0, TAU);
    v.rellenar(TINTA);
    ctx.beginPath();
    ctx.ellipse(0, -1.5, 7.4, 7.4, 0, Math.PI, 0);
    ctx.lineTo(7.4, -2.5);
    ctx.lineTo(-7.4, -2.5);
    v.rellenar(v.deNoche('#d99a45'));
  }
  v.recto();
}
function antena(v: Volumen): void {
  const codo: V3[] = [
    [-4, ALTO + 34, 0],
    [-2, ALTO + 58, 0],
    [-16, ALTO + 60, 0],
  ];
  v.vara(codo, 3.4, '#d99a45', 4.1 * v.f.s);
}

export function dibujarRemache(v: Volumen, t: number): void {
  for (const x of [-44, 44]) {
    const pata: V3[] = [
      [x, 4, -34],
      [x, 4, 34],
    ];
    v.vara(pata, 8, '#6e4a5e', 5 * v.f.s);
  }
  partes(v, [
    [L + 40, ALTO, 0, cola],
    [0, ALTO, 0, cuerpo],
    [38, ALTO + 44, 0, () => v.caja([38, ALTO + 30, 0], [50, 18, 30], '#c27a3c')],
    [2, ALTO + 54, 0, antena],
    [-66, ALTO + 26, 0, () => cabeza(v, t)],
  ]);
}
