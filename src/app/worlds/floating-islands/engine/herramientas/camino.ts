/* Paths: they go anywhere, and where there is no ground a bridge appears. */
import { TAU, TINTA } from '../../../../drawings/pincel';
import { TEXTS } from '../../texts';
import { nivelEn } from '../derivar';
import { K, alisar, enCampo, islaEn, largoDe, recorrer, ultimo } from '../suelo';
import type { Camino, Linea, Punto } from '../tipos';
import { CREMA, POLVO, anillo, type Dicho, type Herramienta, type Taller } from './herramienta';

const T = TEXTS.path;
const CORTO = 34;

export function crearCamino({ mundo, vista, no }: Taller): Herramienta {
  /** `crudos` is what the hand drew; `trazo`, what stays of it. */
  let g: { crudos: Linea; trazo: Camino | null } | null = null;

  /** The nearest place of a path that is there already. */
  function pega(x: number, y: number, menos: Camino | null = null): Punto | null {
    let r: Punto | null = null,
      m = 44;
    for (const c of mundo.camino())
      if (c !== menos)
        for (const q of recorrer(c.puntos, 8)) {
          const d = Math.hypot(q.x - x, q.y - y);
          if (d < m) {
            m = d;
            r = [q.x, q.y];
          }
        }
    return r;
  }
  /** Left just short of another island, the path reaches it: nobody lets go of the finger right on the edge. */
  function alcanza(puntos: Linea): Punto | null {
    const { tierra } = mundo.suelo(),
      islas = mundo.islas(),
      [x, y] = ultimo(puntos);
    if (enCampo(tierra, x, y) > 2) return null;
    const pisa = recorrer(puntos, 10).findLast((q) => enCampo(tierra, q.x, q.y) > 2),
      suya = pisa ? islaEn(islas, pisa.x, pisa.y) : -1;
    for (let r = 16; r <= 150; r += 12)
      for (let k = 0; k < 20; k++) {
        const a = x + Math.cos((k / 20) * TAU) * r,
          b = y + Math.sin((k / 20) * TAU) * r;
        if (enCampo(tierra, a, b) < 30) continue;
        const i = islaEn(islas, a, b);
        if (i >= 0 && i !== suya) return [a, b];
      }
    return null;
  }
  function escribe(fin = false): void {
    if (!g) return;
    const liso = alisar(g.crudos);
    if (largoDe(liso) < CORTO) return;
    const { trazo } = g,
      cola = alcanza(liso) ?? (fin ? pega(...ultimo(liso), trazo) : null),
      nuevo = { puntos: cola ? [...liso, cola] : liso };
    g.trazo = nuevo;
    mundo.camino.update((l) => [...l.filter((c) => c !== trazo), nuevo]);
  }
  const enElAire = (x: number, y: number) => enCampo(mundo.suelo().tierra, x, y) < 2;

  return {
    empieza(p) {
      if (enElAire(p.x, p.y)) return no(T.start);
      g = { crudos: [pega(p.x, p.y) ?? [p.x, p.y]], trazo: null };
      return true;
    },
    sigue(p) {
      if (!g) return;
      const u = ultimo(g.crudos);
      if (Math.hypot(p.x - u[0], p.y - u[1]) < 12) return;
      g.crudos = [...g.crudos, [p.x, p.y]];
      escribe();
    },
    termina() {
      if (!g?.trazo) return no(T.far);
      // What was left hanging far from any island does not stay.
      const liso = alisar(g.crudos),
        q = recorrer(liso, 10);
      let n = q.length;
      while (n > 1 && enElAire(q[n - 1].x, q[n - 1].y)) n--;
      if (n < q.length && !alcanza(liso)) g.crudos = q.slice(0, n + 10).map((o) => [o.x, o.y]);
      escribe(true);
      const [x, y] = ultimo(g.trazo.puntos);
      vista.soltar(x, y * K - nivelEn(mundo.suelo(), x, y), 10, { colores: POLVO, r: 5 });
      return true;
    },
    olvida() {
      g = null;
    },
    dice: (p): Dicho | null => (!g && enElAire(p.x, p.y) ? [T.start, true] : null),
    pinta(c, p, t) {
      if (!g) {
        if (enElAire(p.x, p.y)) return;
        const q = pega(p.x, p.y),
          [x, y] = q ?? [p.x, p.y];
        anillo(c, x, y * K - p.z, q ? 30 : 22, q ? '#ffd37a' : '#f5e3bb', t);
        return;
      }
      if (!g.trazo || !enElAire(p.x, p.y)) return;
      // Over the void there is no path to see yet: the hand leaves a dotted line.
      const vuela = recorrer(g.trazo.puntos, 10).filter((o) => enElAire(o.x, o.y));
      c.lineCap = 'round';
      c.setLineDash([2, 15]);
      c.lineDashOffset = -t * 20;
      for (const [color, ancho] of [
        [TINTA, 9],
        [CREMA, 4.5],
      ] as const) {
        c.strokeStyle = color;
        c.lineWidth = ancho;
        c.beginPath();
        for (const o of vuela) c.lineTo(o.x, o.y * K);
        c.stroke();
      }
    },
  };
}
