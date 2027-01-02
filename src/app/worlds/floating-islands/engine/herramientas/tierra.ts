/* Land: the edge of an island is pulled or bitten. */
import { TINTA } from '../../../../drawings/pincel';
import { TEXTS } from '../../texts';
import { FIJAS, conFuente } from '../derivar';
import { ALTO, K, cabeEnElMundo, enCampo, haciaTierra, hash, ultimo } from '../suelo';
import type { Campo, Golpe, Lienzo, Punto, Toque } from '../tipos';
import {
  CREMA,
  HOJAS,
  MAL,
  POLVO,
  anillo,
  type Dicho,
  type Herramienta,
  type Lugar,
  type Taller,
} from './herramienta';

const T = TEXTS.land;
/** What a drag from a place would do. On an edge, the hand decides with its direction. */
type Modo =
  | {
      readonly que: 'isla' | 'muerde' | 'sube' | 'baja';
      readonly nivel: Golpe['nivel'];
      readonly signo: Golpe['signo'];
      readonly r: number;
    }
  | { readonly que: 'borde'; readonly nivel: Golpe['nivel']; readonly campo: Campo };
interface Gesto {
  readonly modo: Modo;
  readonly desde: Lugar;
  /** How far from the pointer that place is, towards us: when it is on a wall, the place is the foot of the wall. */
  readonly alPie: number;
  /** How many things had lost their ground before it started. */
  readonly caidos: number;
  signo: Golpe['signo'] | 0;
  r: number;
  /** How far behind the hand the brush goes. */
  atras: number;
  puntos: Toque[];
  trazo: Golpe | null;
  aviso: string;
}

export const crearTierra = (taller: Taller): Herramienta => crearRelieve(taller, 0);
export const crearLoma = (taller: Taller): Herramienta => crearRelieve(taller, 1);

function crearRelieve(
  { mundo, vista, frame, puntero, sueloEn, no, despues }: Taller,
  nivel: Golpe['nivel'],
): Herramienta {
  let g: Gesto | null = null,
    quito = false;

  function modoEn(p: Lugar): Modo | null {
    const s = mundo.suelo(),
      t = enCampo(s.tierra, p.x, p.y),
      l = enCampo(s.loma, p.x, p.y);
    if (nivel === 0) {
      if (t < -44 || !haciaTierra(s.tierra, p.x, p.y))
        return { que: 'isla', nivel: 0, signo: 1, r: 88 };
      if (t < 34) return { que: 'borde', nivel: 0, campo: s.tierra };
      return { que: 'muerde', nivel: 0, signo: -1, r: 74 };
    }
    if (Math.abs(l) < 24 && haciaTierra(s.loma, p.x, p.y))
      return { que: 'borde', nivel: 1, campo: s.loma };
    if (l > 0) return { que: 'baja', nivel: 1, signo: -1, r: 74 };
    if (t < 26) return null;
    return { que: 'sube', nivel: 1, signo: 1, r: 96 };
  }
  const motivo = (p: Lugar): string =>
    enCampo(mundo.suelo().tierra, p.x, p.y) > 0 ? T.room : T.onLand;
  /** The buildings and the houses hold their ground: nobody bites under them, nor lifts half of one. */
  function caidos(): number {
    const s = mundo.suelo();
    const apoyos = [
      ...mundo.casas().map((c) => ({ x: c.x, y: c.y, rx: c.ancho / 2, ry: 40 })),
      ...FIJAS.map((f) => ({ x: f.x, y: f.y, rx: f.rx * 0.8, ry: f.ry * 0.7 })),
      ...mundo
        .plazas()
        .filter(conFuente)
        .map((p) => ({ x: p.x, y: p.y, rx: p.r, ry: p.r })),
    ];
    return apoyos.filter(({ x, y, rx, ry }) => {
      const alto = enCampo(s.loma, x, y) > 0;
      return ![
        [0, 0],
        [rx, 0],
        [-rx, 0],
        [0, ry],
        [0, -ry],
        [rx * 0.7, ry * 0.7],
        [-rx * 0.7, ry * 0.7],
      ].every(
        ([a, b]) =>
          enCampo(s.tierra, x + a, y + b) > 0 && enCampo(s.loma, x + a, y + b) > 0 === alto,
      );
    }).length;
  }
  /** From an edge, the direction that goes into the land. */
  const adentro = (f: Campo, x: number, y: number): Punto =>
    (enCampo(f, x, y) <= 0 && haciaTierra(f, x, y)) || [
      enCampo(f, x + 12, y) - enCampo(f, x - 12, y),
      enCampo(f, x, y + 12) - enCampo(f, x, y - 12),
    ];

  /**
   * Where the hand takes the stroke now. The ground changes under it, so it is not the place that is there: it stays at
   * the height where it began, and as far from the pointer. Only new land goes down to its own height.
   */
  function lleva({ desde, modo, signo, alPie }: Gesto): Lugar {
    const p = sueloEn(puntero.x, puntero.y, signo > 0 && !modo.nivel ? 0 : desde.z);
    return { ...p, y: p.y + alPie };
  }
  function escribe(gesto: Gesto, puntos: Toque[]): void {
    if (!gesto.signo) return;
    const antes = mundo.tierra(),
      base = ultimo(antes) === gesto.trazo ? antes.slice(0, -1) : antes;
    const trazo: Golpe = { puntos, signo: gesto.signo, nivel: gesto.modo.nivel };
    mundo.tierra.set([...base, trazo]);
    if (caidos() > gesto.caidos) {
      mundo.tierra.set(antes);
      gesto.aviso = T.built;
      return;
    }
    gesto.aviso = '';
    gesto.trazo = trazo;
    gesto.puntos = puntos;
  }

  return {
    empieza(p) {
      if (!cabeEnElMundo(p.x, p.y)) return no(T.end);
      const modo = modoEn(p);
      if (!modo) return no(motivo(p));
      const signo = modo.que === 'borde' ? 0 : modo.signo,
        r = modo.que === 'borde' ? 0 : modo.r;
      g = {
        modo,
        desde: p,
        alPie: p.y - sueloEn(puntero.x, puntero.y, p.z).y,
        signo,
        r,
        atras: 0,
        puntos: [],
        trazo: null,
        caidos: caidos(),
        aviso: '',
      };
      escribe(g, [[p.x, p.y, r]]);
      return true;
    },
    sigue() {
      if (!g) return;
      let p = lleva(g);
      if (!g.signo && g.modo.que === 'borde') {
        const { x, y } = g.desde,
          dx = p.x - x,
          dy = p.y - y;
        if (Math.hypot(dx, dy) < 14) return;
        const [gx, gy] = adentro(g.modo.campo, x, y),
          l = Math.hypot(gx, gy) || 1;
        g.signo = dx * gx + dy * gy > 0 ? -1 : 1;
        g.r = g.signo < 0 ? 58 : g.modo.nivel ? 80 : 78;
        // The brush goes a little behind the hand, so that the edge is what the hand pulls.
        g.atras = g.signo > 0 ? 34 : 26;
        const a = g.signo > 0 ? 20 : -g.r * 0.6;
        g.puntos = [[x + (gx / l) * a, y + (gy / l) * a, g.r]];
        p = lleva(g);
      }
      const u = ultimo(g.puntos) ?? [g.desde.x, g.desde.y, g.r],
        dx = p.x - u[0],
        dy = p.y - u[1],
        d = Math.hypot(dx, dy),
        paso = d - g.atras;
      if (paso < 12) return;
      const nuevo: Toque = [u[0] + (dx / d) * paso, u[1] + (dy / d) * paso, g.r];
      if (!cabeEnElMundo(nuevo[0], nuevo[1])) {
        g.aviso = T.end;
        return;
      }
      escribe(g, [...g.puntos, nuevo]);
      if (!g.aviso && hash(g.puntos.length, 1, 300) > 0.45)
        vista.soltar(nuevo[0], nuevo[1] * K - p.z, 3, {
          colores: g.signo > 0 ? HOJAS : POLVO,
          r: 5,
          hoja: g.signo > 0,
          ancho: 90,
          sube: 70,
        });
    },
    termina() {
      if (!g?.trazo) {
        if (g?.aviso) return no(g.aviso);
        frame.say(T.drag);
        despues(2600, () => frame.say(null));
        return false;
      }
      const [x, y] = ultimo(g.puntos),
        crece = g.signo > 0;
      quito = !crece;
      vista.golpe(x, y, crece ? 70 : -60);
      vista.soltar(x, y * K - (g.modo.nivel ? ALTO : 0), 16, {
        colores: crece ? [...HOJAS, ...POLVO] : POLVO,
        r: 6,
        ancho: 130,
        sube: 90,
        fuerza: 120,
      });
      return true;
    },
    olvida() {
      g = null;
    },
    quita: () => quito,
    dice(p): Dicho {
      if (!g) {
        if (!cabeEnElMundo(p.x, p.y)) return [T.end, true];
        const modo = modoEn(p);
        if (!modo) return [motivo(p), true];
        return [
          { isla: T.island, borde: T.edge, muerde: T.bite, sube: T.terrace, baja: T.lower }[
            modo.que
          ],
        ];
      }
      if (g.aviso) return [g.aviso, true];
      if (!g.trazo) return [T.how];
      return [g.modo.nivel ? (g.signo > 0 ? T.rises : T.lowers) : g.signo > 0 ? T.grows : T.bites];
    },
    pinta(c, p, t) {
      if (g ? g.signo : !cabeEnElMundo(p.x, p.y)) return;
      const m = g?.modo ?? modoEn(p);
      if (!m) {
        if (enCampo(mundo.suelo().tierra, p.x, p.y) > 0) anillo(c, p.x, p.y * K - p.z, 96, MAL, t);
        return;
      }
      if (m.que === 'borde') flechas(c, p, adentro(m.campo, p.x, p.y), t);
      else
        anillo(
          c,
          p.x,
          p.y * K - p.z,
          m.r,
          m.que === 'isla' || m.que === 'sube' ? '#b6dc9e' : null,
          t,
        );
    },
  };

  /** Two arrows across the edge: it goes both ways. */
  function flechas(c: Lienzo, p: Lugar, [gx, gy]: Punto, t: number): void {
    const l = Math.hypot(gx, gy * K) || 1,
      lejos = 24 + Math.sin(t * 5) * 3,
      k = puntero.dedo ? 1.3 : 1;
    c.lineCap = c.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const ux = (gx / l) * s,
        uy = ((gy * K) / l) * s,
        x = p.x + ux * lejos * k,
        y = p.y * K - p.z + uy * lejos * k,
        fx = x + ux * 24,
        fy = y + uy * 24;
      for (const [color, ancho] of [
        [TINTA, 10],
        [CREMA, 5],
      ] as const) {
        c.strokeStyle = color;
        c.lineWidth = ancho;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(fx, fy);
        c.moveTo(fx - ux * 10 - uy * 9, fy - uy * 10 + ux * 9);
        c.lineTo(fx, fy);
        c.lineTo(fx - ux * 10 + uy * 9, fy - uy * 10 - ux * 9);
        c.stroke();
      }
    }
  }
}
