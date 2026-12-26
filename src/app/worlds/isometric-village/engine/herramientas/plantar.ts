/* Plant: it only leaves seeds. What each one becomes is computed, so it can be told before letting go. */
import { computed, signal } from '@angular/core';
import { TEXTS } from '../../texts';
import { conLugar, dosPorDos, loQueCrece } from '../crecer';
import { superficie } from '../guia';
import { U } from '../iso';
import { EN_OBRA, celda, xDe, yDe } from '../mapa';
import { NADA, type Dicho, type Herramienta, type Taller } from './herramienta';

const T = TEXTS.seeds;
export function crearPlantar({ mundo, vista }: Taller): Herramienta {
  const { semillas, calles, ocupadas, picos, plantas, terreno, agua } = mundo,
    donde = signal(0);
  /** What would grow there with one more seed. */
  const brotaria = computed(() => {
    const brotes = conLugar(new Set([...semillas(), donde()]), calles(), ocupadas(), picos()),
      huertos = dosPorDos(brotes, terreno());
    return loQueCrece(brotes, huertos, terreno(), calles()).get(donde());
  });
  /** Why nothing can be sown there, or null. */
  function porQueNo(c: number): string | null {
    if (ocupadas().has(c)) return TEXTS.house;
    if (calles().has(c)) return TEXTS.path;
    donde.set(c);
    return EN_OBRA.has(c) || !brotaria() ? TEXTS.not : null;
  }
  return {
    pasa({ p }) {
      const c = p && celda(p.x, p.y);
      if (c === null || semillas().has(c) || porQueNo(c)) return false;
      semillas.update((ss) => new Set([...ss, c]));
      const x = (xDe(c) + 0.5) * U,
        y = (yDe(c) + 0.5) * U;
      vista.motas.soplar(agua().has(c) ? 'gota' : 'hoja', x, y, superficie(mundo, c));
      vista.guia.brincar(c, vista.tiempos.ahora());
      return true;
    },
    olvida: () => undefined,
    muestra({ p }, _t, pulsada) {
      if (!p) return NADA;
      const c = celda(p.x, p.y),
        no = porQueNo(c);
      if (pulsada) return { dicho: null, marcas: [vista.guia.cuadro(p, { mal: !!no })] };
      const dicho: Dicho = no
        ? [no, true]
        : plantas().has(c)
          ? [T.taken, true]
          : [T.here(TEXTS.plants[brotaria()!])];
      return { dicho, marcas: [vista.guia.cuadro(p, { mal: dicho[1] })] };
    },
  };
}
