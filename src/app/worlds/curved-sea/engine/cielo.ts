/* The sky: it turns when the ship turns, and what is far sinks slowly behind the sea. */
import { azar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import type { Camara } from './camara';
import type { Dibujos } from './dibujos';
import { R, vuelta } from './esfera';
import type { Hoja, Hojas } from './hojas';
import type { Lienzo } from './tipos';
import type { Trazos } from './trazos';

const NOCHE = '#15123c',
  /** The air, from the top to the horizon, and how much of it is over each color. */
  AIRE = ['#1f1850', '#33246c', '#553a89', '#8d579d', '#d485a5', '#ffc7a1'],
  CAPAS = [0.86, 0.62, 0.42, 0.26, 0.13, 0.045];

/** Something in the sky: `az` all around, `el` over the horizon, and how much light it leaves on the sea. */
export interface Astro {
  readonly que: 'luna' | 'gigante' | 'chica';
  readonly az: number;
  readonly el: number;
  readonly r: number;
  readonly brilla: number;
  readonly tono: string;
}
export const ASTROS: readonly Astro[] = [
  { que: 'luna', az: -0.34, el: 0.075, r: 0.145, brilla: 1, tono: '#ffe9bd' },
  { que: 'gigante', az: 1.45, el: 0.15, r: 0.17, brilla: 0.5, tono: '#ffd0c4' },
  { que: 'chica', az: 0.55, el: 0.27, r: 0.12, brilla: 0, tono: '#bff0e4' },
  { que: 'luna', az: 3, el: 0.13, r: 0.1, brilla: 0.75, tono: '#ffe9bd' },
  { que: 'chica', az: -1.9, el: 0.16, r: 0.2, brilla: 0.4, tono: '#bff0e4' },
];
/** How high the stars go over the horizon, in radians. */
const TECHO = 1.25;
const ESTRELLAS = Array.from({ length: 900 }, (_, k) => ({
  az: azar(k * 1.31) * TAU,
  el: azar(k * 2.77) * TECHO,
  r: 0.7 + azar(k * 5.1) ** 4 * 2.2,
  late: azar(k * 9.7) * 6,
  color: ['#fff6e6', '#ffe3b0', '#d9ccff', '#bfe9f0'][k % 4],
}));
const VIENTOS = Array.from({ length: 7 }, (_, k) => ({
  el: 0.05 + k * 0.034 + azar(k) * 0.02,
  largo: 0.25 + azar(k * 3) * 0.4,
  az: azar(k * 7) * TAU,
  corre: 0.004 * (1 + (k % 3)),
}));

/** How much the view turned, and how far the ship went. */
export interface Rumbo {
  readonly rumbo: number;
  readonly avance: number;
}
export type Cielo = ReturnType<typeof crearCielo>;

export function crearCielo(
  { cam, P, verCielo }: Camara,
  { aroDe }: Trazos,
  { poner }: Hojas,
  dibujos: Dibujos,
) {
  const hojaDe = (a: Astro): Hoja => dibujos.astro(a.que);

  function estrellas(c: Lienzo, t: number, { rumbo, avance }: Rumbo): void {
    // The ones of the same color and nearly the same light, all at once.
    const grupos = new Map<string, Path2D>();
    for (const s of ESTRELLAS) {
      const el = 0.05 + ((((s.el - avance * 0.00005) % TECHO) + TECHO) % TECHO);
      if (!verCielo(vuelta(s.az + rumbo), el)) continue;
      const { x, y } = P;
      if (x < -5 || x > cam.W + 5 || y < -5 || y > cam.H) continue;
      const r = s.r * cam.foco * 0.00125,
        luz = (el < 0.1 ? 0.45 : 1) * (0.72 + 0.28 * Math.sin(t * 1.6 + s.late)),
        clave = `${s.color} ${Math.round(luz * 12) / 12}`;
      let q = grupos.get(clave);
      if (!q) grupos.set(clave, (q = new Path2D()));
      if (s.r > 1.9) {
        q.moveTo(x, y - r * 3);
        q.quadraticCurveTo(x, y, x + r * 3, y);
        q.quadraticCurveTo(x, y, x, y + r * 3);
        q.quadraticCurveTo(x, y, x - r * 3, y);
        q.quadraticCurveTo(x, y, x, y - r * 3);
      } else {
        q.moveTo(x + r, y);
        q.arc(x, y, r, 0, TAU);
      }
    }
    for (const [clave, q] of grupos) {
      const [color, luz] = clave.split(' ');
      c.fillStyle = color;
      c.globalAlpha = +luz;
      c.fill(q);
    }
    c.globalAlpha = 1;
  }
  /** Thin lines that follow the curve of the horizon. */
  function vientos(c: Lienzo, t: number, rumbo: number): void {
    c.strokeStyle = '#ffe3cf';
    c.lineCap = 'round';
    c.globalAlpha = 0.28;
    c.lineWidth = cam.foco * 0.0017;
    c.beginPath();
    VIENTOS.forEach(({ el, largo, az, corre }, k) => {
      const medio = vuelta(az + rumbo + t * corre);
      let sigue = false;
      for (let i = 0; i <= 16; i++) {
        const esta = verCielo(medio + (i / 16 - 0.5) * largo, el + Math.sin(i * 0.7 + k) * 0.003);
        if (esta && sigue) c.lineTo(P.x, P.y);
        else if (esta) c.moveTo(P.x, P.y);
        sigue = esta;
      }
    });
    c.stroke();
    c.globalAlpha = 1;
  }

  return {
    pintar(c: Lienzo, t: number, va: Rumbo): void {
      const { W, H, alto, foco } = cam;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = NOCHE;
      c.fillRect(0, 0, W, H);
      // The air is a thin skin around the ball: from far, the ball is seen with it.
      CAPAS.forEach((a, k) => {
        c.beginPath();
        aroDe(c, Math.acos((R + a * Math.min(alto, 700)) / (R + alto)));
        c.fillStyle = AIRE[k];
        c.fill();
      });
      estrellas(c, t, va);
      for (const a of ASTROS) {
        const az = vuelta(a.az + va.rumbo),
          e = (a.r * foco) / 100;
        if (!verCielo(az, a.el) || P.x < -150 * e || P.x > W + 150 * e) continue;
        poner(c, hojaDe(a), { x: P.x, y: P.y, ang: Math.sin(az) * 0.4, ex: e, ey: e });
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (alto < 1500) vientos(c, t, va.rumbo);
    },
  };
}
