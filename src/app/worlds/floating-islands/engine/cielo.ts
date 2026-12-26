/* What is behind the world: space, a planet with its ring, and islands that nobody can reach. */
import { limitar } from '../../../drawings/azar';
import { TAU, bola } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { curva, pintarIsla } from './pintar';
import { PLANTAS } from './plantas';
import { K, capas, contornos, enCampo, hash, ruido, separar } from './suelo';
import type { Toque } from './tipos';

interface Medidas {
  readonly w: number;
  readonly h: number;
  readonly dpr: number;
}
interface Fondo {
  readonly c: HTMLCanvasElement;
  readonly W: number;
  readonly H: number;
}
interface Lejana {
  readonly c: HTMLCanvasElement;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly fase: number;
  readonly cerca: number;
}

export function crearCielo(lienzo: HTMLCanvasElement, camara: Camara) {
  const cc = lienzo.getContext('2d', { alpha: false })!;
  let fondo: Fondo | null = null,
    lejanas: Lejana[] = [],
    pintado = '';
  return {
    /** The window changed: all of it is painted again the next time. */
    olvidar(): void {
      fondo = null;
    },
    dibujar(t: number, dpr: number): void {
      const { cam, LIMITE } = camara,
        { w, h } = camara.tamano();
      if (!fondo) {
        fondo = pintarFondo({ w, h, dpr });
        lejanas = pintarLejanas({ w, h, dpr });
        pintado = '';
      }
      const k = [
        w,
        h,
        dpr,
        cam.x.toFixed(1),
        cam.y.toFixed(1),
        cam.e.toFixed(3),
        Math.round(t * 8),
      ].join();
      if (k === pintado) return;
      pintado = k;
      const mx = limitar(cam.x / LIMITE.x, -1, 1),
        my = limitar(cam.y / LIMITE.y, -1, 1);
      cc.setTransform(dpr, 0, 0, dpr, 0, 0);
      cc.drawImage(
        fondo.c,
        (-(fondo.W - w) / 2) * (1 + mx),
        (-(fondo.H - h) / 2) * (1 + my),
        fondo.W,
        fondo.H,
      );
      const z = 0.75 + 0.25 * (cam.e / camara.lejos());
      for (const s of lejanas) {
        const sube = t ? Math.sin(t * 0.35 + s.fase) * 4 : 0;
        cc.drawImage(
          s.c,
          w / 2 + ((s.x * w) / 2) * z - cam.x * s.cerca - (s.w * z) / 2,
          h / 2 + s.y * h * z - cam.y * s.cerca - (s.h * z) / 2 + sube,
          s.w * z,
          s.h * z,
        );
      }
    },
  };
}

function pintarFondo({ w, h, dpr }: Medidas): Fondo {
  const c = document.createElement('canvas'),
    W = Math.ceil(w * 1.12),
    H = Math.ceil(h * 1.12),
    q = Math.min(dpr, 1.5);
  c.width = W * q;
  c.height = H * q;
  const g = c.getContext('2d')!;
  g.scale(q, q);
  const d = g.createLinearGradient(0, 0, 0, H);
  d.addColorStop(0, '#12133d');
  d.addColorStop(0.45, '#2c2868');
  d.addColorStop(0.8, '#57418f');
  d.addColorStop(1, '#7a559f');
  g.fillStyle = d;
  g.fillRect(0, 0, W, H);
  // Clouds of dust in flat layers, one lighter over the other.
  const paso = 26,
    nx = Math.ceil(W / paso) + 5,
    ny = Math.ceil(H / paso) + 5,
    campo = new Float32Array(nx * ny),
    u = Math.min(W, 1900) / 1900;
  for (const [s, iso, color] of [
    [41, 0.55, 'rgba(92, 74, 168, .28)'],
    [41, 0.63, 'rgba(124, 92, 190, .24)'],
    [47, 0.6, 'rgba(214, 120, 176, .15)'],
    [47, 0.69, 'rgba(240, 150, 176, .13)'],
  ] as const) {
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = i * paso,
          y = j * paso;
        campo[j * nx + i] =
          !i || !j || i === nx - 1 || j === ny - 1
            ? -9
            : ruido(x / (430 * u) + y / 900, y / (190 * u) - x / 1500, s) * 0.62 +
              ruido(x / (150 * u), y / (80 * u), s + 1) * 0.38;
      }
    g.fillStyle = color;
    for (const l of contornos(campo, iso, {
      nx,
      ny,
      cx: paso,
      cy: paso,
      x0: -2 * paso,
      y0: -2 * paso,
    }))
      g.fill(curva(l));
  }
  const n = Math.round((W * H) / 5200);
  for (let k = 0; k < n; k++) {
    const x = hash(k, 1, 42) * W,
      y = hash(k, 2, 42) * H,
      r = 0.6 + hash(k, 3, 42) ** 5 * 2;
    g.globalAlpha = 0.35 + hash(k, 4, 42) * 0.6;
    bola(g, x, y, r, k % 7 ? '#fff6e6' : '#ffd9a8');
  }
  g.globalAlpha = 1;
  g.fillStyle = '#fff6e6';
  for (let k = 0; k < n / 34; k++) {
    const x = hash(k, 5, 42) * W,
      y = hash(k, 6, 42) * H,
      r = 5 + hash(k, 7, 42) * 6;
    g.beginPath();
    for (let a = 0; a < 8; a++) {
      const q2 = a % 2 ? r * 0.2 : r;
      g.lineTo(x + Math.cos((a * Math.PI) / 4) * q2, y + Math.sin((a * Math.PI) / 4) * q2);
    }
    g.fill();
  }
  // The planet behind, big and pale: what is near stands out against it.
  const R = Math.max(190, Math.min(h * 0.43, w * 0.3)),
    px = W * (w < 700 ? 0.62 : 0.43),
    py = H * 0.3;
  const aro = (a: number, b: number): void => {
    g.save();
    g.translate(px, py);
    g.rotate(-0.2);
    g.beginPath();
    g.ellipse(0, 0, R * 1.62, R * 0.36, 0, a, b);
    for (const [l, color] of [
      [R * 0.115, '#8d6fb4'],
      [R * 0.06, '#b48fc4'],
    ] as const) {
      g.lineWidth = l;
      g.strokeStyle = color;
      g.stroke();
    }
    g.restore();
  };
  aro(Math.PI, TAU);
  g.save();
  g.beginPath();
  g.arc(px, py, R, 0, TAU);
  g.clip();
  g.fillStyle = '#6f569c';
  g.fillRect(px - R, py - R, 2 * R, 2 * R);
  bola(g, px - R * 0.13, py - R * 0.12, R * 0.98, '#8a6bae');
  bola(g, px - R * 0.26, py - R * 0.24, R * 0.86, '#a37fbd');
  g.globalCompositeOperation = 'soft-light';
  g.translate(px, py);
  g.rotate(-0.2);
  for (const [y, a, o] of [
    [-0.72, 0.12, 0.5],
    [-0.4, 0.17, 0.35],
    [0.02, 0.12, 0.5],
    [0.36, 0.2, 0.32],
    [0.76, 0.1, 0.45],
  ]) {
    g.globalAlpha = o;
    g.fillStyle = '#ffd2c9';
    g.beginPath();
    g.moveTo(-R, y * R);
    for (let k = 0; k <= 10; k++)
      g.lineTo(-R + k * R * 0.2, y * R + Math.sin(k * 1.4 + y * 9) * R * 0.025);
    for (let k = 10; k >= 0; k--)
      g.lineTo(-R + k * R * 0.2, (y + a) * R + Math.sin(k * 1.1 + y * 5) * R * 0.03);
    g.fill();
  }
  g.restore();
  aro(0, Math.PI);
  return { c, W, H };
}
function pintarLejanas({ w, h, dpr }: Medidas): Lejana[] {
  const chico = w < 700 ? 0.62 : 1;
  const hechas: [puntos: Toque[], escala: number, x: number, y: number, bruma: number][] = [
    [
      [
        [0, 0, 150],
        [180, 20, 120],
      ],
      0.4,
      -0.86,
      -0.18,
      0.5,
    ],
    [[[0, 0, 110]], 0.34, -0.36, -0.44, 0.56],
    [
      [
        [0, 0, 170],
        [-150, 40, 110],
      ],
      0.42,
      0.56,
      -0.4,
      0.5,
    ],
    [
      [
        [0, 0, 120],
        [110, -20, 80],
      ],
      0.36,
      0.93,
      -0.12,
      0.55,
    ],
    [[[0, 0, 90]], 0.3, 0.2, -0.47, 0.62],
    [
      [
        [0, 0, 140],
        [120, 0, 90],
      ],
      0.46,
      -0.62,
      0.36,
      0.42,
    ],
    [[[0, 0, 100]], 0.4, 0.72, 0.4, 0.44],
  ];
  return hechas.map(([puntos, e, x, y, bruma], k) => {
    const c = pintarLejana(puntos, k, e * chico * Math.min(dpr, 1.5) * Math.max(0.8, h / 900)),
      g = c.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = bruma + 0.12;
    g.fillStyle = y < 0.2 ? '#5a489a' : '#6a4f9c';
    g.fillRect(0, 0, c.width, c.height);
    return {
      c,
      x,
      y,
      w: c.width / Math.min(dpr, 1.5),
      h: c.height / Math.min(dpr, 1.5),
      fase: k * 1.7,
      cerca: 0.16 + e * 0.35,
    };
  });
}

/** An island with some trees, still without the color of the air between us. `q` is its scale, in pixels. */
export function pintarLejana(puntos: Toque[], k: number, q: number): HTMLCanvasElement {
  const f = capas(1, 40)([{ puntos }]),
    sola = separar({ tierra: f, loma: new Float32Array(f.length).fill(-60) })[0],
    isla = { ...sola, fondo: sola.fondo * 1.35 };
  const nada = { agua: [], honda: [], caminos: [], plazas: [], sombras: [], silvestre: [] },
    b = isla.caja,
    c = document.createElement('canvas');
  const x0 = b.x0 - 40,
    y0 = b.y0 * K - 190,
    W = b.x1 - b.x0 + 80,
    H = b.y1 * K + isla.fondo * 1.3 - y0;
  c.width = W * q;
  c.height = H * q;
  const g = c.getContext('2d')!;
  g.setTransform(q, 0, 0, q, -x0 * q, -y0 * q);
  pintarIsla(g, isla, { bajo: nada, alto: nada, escaleras: [] }, 50 + k);
  const plantas: [x: number, y: number, s: number][] = [];
  for (let t = 0; t < 26; t++) {
    const px = b.x0 + hash(t, k, 43) * (b.x1 - b.x0),
      py = b.y0 + hash(t, k, 44) * (b.y1 - b.y0);
    if (enCampo(f, px, py) > 26 && !plantas.some((o) => Math.hypot(o[0] - px, o[1] - py) < 60))
      plantas.push([px, py, t]);
  }
  for (const [px, py, t] of plantas.sort((a, z) => a[1] - z[1])) {
    g.save();
    g.translate(px, py * K);
    PLANTAS[(['pino', 'manzano', 'arbusto', 'pino', 'ambar'] as const)[t % 5]].d(g, t);
    g.restore();
  }
  return c;
}
