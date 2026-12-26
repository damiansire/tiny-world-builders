/* Seeds: what grows depends on the place where each one falls. */
import { TEXTS } from '../../texts';
import { brote } from '../derivar';
import { PLANTAS } from '../plantas';
import { K, hash } from '../suelo';
import { GOTAS, HOJAS, type Dicho, type Herramienta, type Lugar, type Taller } from './herramienta';

/** The seeds of one gesture have the next numbers, so that the one that is shown is the one that grows. */
const POR_MANO = 1000;

export function crearPlantar({ mundo, vista, no, numero }: Taller): Herramienta {
  let g: { cuantas: number; ultima: Lugar } | null = null,
    mano = numero();
  const clave = (n: number) => mano * POR_MANO + n;

  function echar(p: Lugar): void {
    if (!g) return;
    const n = g.cuantas,
      k = clave(n),
      s = {
        x: p.x + (n && (hash(k, 1, 302) - 0.5) * 40),
        y: p.y + (n && (hash(k, 2, 302) - 0.5) * 50),
        k,
      };
    g.ultima = p;
    const b = brote(s, mundo.entorno());
    if (!b || mundo.plantas().some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 24)) return;
    g.cuantas++;
    mundo.semillas.update((l) => [...l, s]);
    vista.soltar(b.x, b.y * K - b.z - 8, 5, {
      colores: b.tipo === 'nenufar' ? GOTAS : HOJAS,
      r: 5,
      hoja: true,
      sube: 100,
    });
  }
  return {
    empieza(p) {
      g = { cuantas: 0, ultima: p };
      echar(p);
      return true;
    },
    sigue(p) {
      if (g && Math.hypot(p.x - g.ultima.x, p.y - g.ultima.y) > 46) echar(p);
    },
    termina() {
      if (!g?.cuantas) return no(TEXTS.seeds.none);
      mano = numero();
      return true;
    },
    olvida() {
      g = null;
    },
    dice(p): Dicho {
      if (g?.cuantas) return [TEXTS.seeds.count(g.cuantas)];
      const b = brote({ x: p.x, y: p.y, k: clave(0) }, mundo.entorno());
      return b ? [TEXTS.plants[b.tipo]] : [TEXTS.seeds.none, true];
    },
    pinta(c, p) {
      if (g) return;
      const k = clave(0),
        b = brote({ x: p.x, y: p.y, k }, mundo.entorno());
      if (!b) return;
      c.globalAlpha = 0.62;
      c.translate(p.x, p.y * K - p.z);
      PLANTAS[b.tipo].d(c, (k % 4) + 2);
    },
  };
}
