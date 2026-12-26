/* Houses: a tap puts one, and a tap on one adds a floor. */
import { TAU, TINTA } from '../../../../drawings/pincel';
import { TEXTS } from '../../texts';
import { altoDeCasa, dibujarCasa, hastaElUltimoPiso, loQueTarda } from '../casas';
import { FIJAS, algunaCasaCerca, nivelEn } from '../derivar';
import { cajaDeCasa } from '../dibujar-cosa';
import { poner } from '../estampas';
import { K, enCampo } from '../suelo';
import type { Casa, CasaDePie, Estilo } from '../tipos';
import type { Vista } from '../vista';
import type { Mundo } from '../mundo';
import {
  CREMA,
  HOJAS,
  MAL,
  POLVO,
  type Dicho,
  type Herramienta,
  type Lugar,
  type Taller,
} from './herramienta';

const T = TEXTS.house;
export const ESTILOS: readonly Estilo[] = ['gema', 'hongo', 'taller'];
const ANCHOS: Record<Estilo, number> = { gema: 126, hongo: 122, taller: 130 };
const PISOS = 4;

/** The house under a pixel, looking first at the ones in front. */
export function casaEn(mundo: Mundo, vista: Vista, px: number, py: number): CasaDePie | undefined {
  const { x, sy } = vista.camara.aMundo(px, py);
  let r: CasaDePie | undefined;
  for (const c of mundo.casasDePie()) {
    const pie = c.y * K - c.z;
    if (
      Math.abs(x - c.x) < c.ancho / 2 + 16 &&
      sy < pie + 22 &&
      sy > pie - altoDeCasa(c) &&
      (!r || c.y > r.y)
    )
      r = c;
  }
  return r;
}

export function crearCasa({
  mundo,
  vista,
  frame,
  puntero,
  sueloEn,
  no,
  despues,
  numero,
}: Taller): Herramienta {
  /** The house where the finger went down, if there was one. */
  let g: { readonly sobre: number | undefined } | null = null,
    siguiente = numero();

  const tocada = () => casaEn(mundo, vista, puntero.x, puntero.y);
  function nueva({ x, y }: { x: number; y: number }): Casa {
    const estilo = frame.variant('casa') as Estilo;
    return {
      c: 100 + siguiente,
      x,
      y,
      ancho: ANCHOS[estilo] + (siguiente % 3) * 7,
      pisos: 1,
      estilo,
    };
  }
  /** Why it does not fit there, or nothing. */
  function estorbo({ x, y, ancho }: Casa): string {
    const s = mundo.entorno(),
      rx = ancho / 2 + 4,
      ry = 44,
      alto = enCampo(s.suelo.loma, x, y) > 0;
    for (let k = 0; k <= 12; k++) {
      const a = k ? x + Math.cos((k / 12) * TAU) * rx : x,
        b = k ? y + Math.sin((k / 12) * TAU) * ry : y;
      if (enCampo(s.suelo.tierra, a, b) < 5) return T.land;
      if (enCampo(s.suelo.loma, a, b) > 0 !== alto) return T.uneven;
      if (enCampo(s.mojado, a, b) > 0) return T.water;
      if (enCampo(s.pisado, a, b) > 0 || s.plazas.some((q) => Math.hypot(q.x - a, q.y - b) < q.r))
        return T.path;
    }
    if (FIJAS.some((f) => ((f.x - x) / (f.rx + rx)) ** 2 + ((f.y - y) / (f.ry + ry)) ** 2 < 1))
      return T.near;
    return algunaCasaCerca(
      s.casas,
      x,
      y,
      (c) => ((c.x - x) / (c.ancho / 2 + rx + 8)) ** 2 + ((c.y - y) / 98) ** 2 < 1,
    )
      ? T.near
      : '';
  }
  /** A little water or a path beside is no reason to say no: the house moves to the nearest place where it fits. */
  function encaja(p: Lugar): Lugar {
    const n = nueva(p),
      s = mundo.suelo();
    if (!estorbo(n)) return p;
    for (let r = 12; r <= 84; r += 12)
      for (let k = 0; k < 18; k++) {
        const x = p.x + Math.cos((k / 18) * TAU) * r,
          y = p.y + Math.sin((k / 18) * TAU) * r;
        if (enCampo(s.tierra, x, y) > 5 && !estorbo({ ...n, x, y }))
          return { x, y, z: nivelEn(s, x, y) };
      }
    return p;
  }
  /** With a finger the house goes over it, so that the hand does not cover it. */
  const donde = (p: Lugar): Lugar => encaja(puntero.dedo ? sueloEn(puntero.x, puntero.y - 44) : p);

  function subir(casa: CasaDePie): boolean {
    if (casa.pisos >= PISOS) return no(T.top);
    mundo.casas.update((l) => l.map((c) => (c.c === casa.c ? { ...c, pisos: c.pisos + 1 } : c)));
    vista.renacer(
      casa.clave,
      vista.ahora() - hastaElUltimoPiso({ ...casa, pisos: casa.pisos + 1 }),
    );
    vista.golpe(casa.x, casa.y, 60);
    vista.soltar(casa.x, casa.y * K - casa.z - altoDeCasa(casa) * 0.6, 14, {
      colores: POLVO,
      r: 7,
      ancho: casa.ancho,
      sube: 60,
    });
    return true;
  }
  return {
    empieza() {
      g = { sobre: tocada()?.c };
      return true;
    },
    sigue() {
      /* The house goes with the finger: `pinta` shows where. */
    },
    termina(p) {
      const casa = tocada();
      if (casa && g?.sobre === casa.c) return subir(casa);
      const { x, y, z } = donde(p),
        c = nueva({ x, y }),
        mal = estorbo(c);
      if (mal) return no(mal);
      siguiente = numero();
      mundo.casas.update((l) => [...l, c]);
      vista.renacer('h' + c.c);
      vista.golpe(x, y, 95);
      vista.soltar(x, y * K - z, 18, {
        colores: POLVO,
        r: 8,
        ancho: c.ancho,
        sube: 40,
        fuerza: 130,
      });
      despues(loQueTarda(c) * 1000 - 200, () => {
        vista.soltar(x, y * K - z, 10, {
          colores: [...POLVO, ...HOJAS],
          r: 5,
          ancho: c.ancho,
          sube: 60,
        });
        vista.golpe(x, y, 45);
      });
      return true;
    },
    olvida() {
      g = null;
    },
    dice(p): Dicho | null {
      const c = tocada();
      if (c && (!g || g.sobre === c.c)) return c.pisos >= PISOS ? [T.top, true] : [T.floor];
      const mal = estorbo(nueva(donde(p)));
      return mal ? [mal, true] : null;
    },
    pinta(c, p, t) {
      const h = tocada();
      if (h && (!g || g.sobre === h.c)) {
        const y = h.y * K - h.z - altoDeCasa(h) - 34 + Math.sin(t * 5) * 4;
        c.lineCap = c.lineJoin = 'round';
        for (const [color, ancho] of [
          [TINTA, 12],
          [CREMA, 6],
        ] as const) {
          c.strokeStyle = color;
          c.lineWidth = ancho;
          c.beginPath();
          c.moveTo(h.x - 15, y + 8);
          c.lineTo(h.x, y - 6);
          c.lineTo(h.x + 15, y + 8);
          c.stroke();
        }
        return;
      }
      const q = donde(p),
        idea = nueva(q),
        mal = estorbo(idea);
      c.translate(q.x, q.y * K - q.z);
      c.beginPath();
      c.ellipse(0, 0, idea.ancho / 2 + 18, 34, 0, 0, TAU);
      c.fillStyle = mal ? 'rgba(255, 125, 104, .4)' : 'rgba(255, 246, 230, .42)';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = mal ? MAL : CREMA;
      c.setLineDash([9, 7]);
      c.lineDashOffset = -t * 20;
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = mal ? 0.45 : 0.85;
      poner(
        c,
        vista.estampas.de(
          ['idea', idea.estilo, idea.ancho, idea.c % 4].join(),
          cajaDeCasa(idea),
          (d) => dibujarCasa(d, idea),
          q.x,
        ),
      );
    },
  };
}
