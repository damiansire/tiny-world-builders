/* House: a tap on the page folds one, and a tap on a house adds a floor. */
import { TAU } from '../../../../drawings/pincel';
import { TEXTS } from '../../texts';
import { tam } from '../camara';
import { enCasa } from '../derivar';
import { fino } from '../lineas';
import { enFija } from '../pagina';
import { CREMA } from '../papel';
import { ROJA, tintaDeCasa } from '../tinta';
import type { Casa, Estilo } from '../tipos';
import {
  enLaPagina,
  piezaEn,
  type Dicho,
  type Herramienta,
  type Punta,
  type Taller,
} from './herramienta';

const T = TEXTS.house;
export const ESTILOS: readonly Estilo[] = ['gema', 'hongo', 'taller'];
const ANCHOS = [130, 112, 148, 124],
  PISOS = 5;
/** Farther than this, in pixels, the finger is looking for a place and not for a floor. */
const ARRASTRA = 12;

/** The house that is seen under the hand, also behind a lamp or some flags. */
function casaEn(taller: Taller, q: Punta): Casa | null {
  if (!taller.mundo.abierto()) return planoEn(taller, q);
  const p = piezaEn(taller, q, ['casa'], ['farol', 'banderines']);
  return (p?.tipo === 'casa' && taller.mundo.casas().find((c) => c.id === p.casa.id)) || null;
}
/** On the flat page, the one whose plan is there. */
export function planoEn({ mundo, vista }: Taller, { X, Y }: Punta): Casa | null {
  const { camara } = vista;
  for (const c of [...mundo.casas()].sort((a, b) => a.z - b.z)) {
    const [x, y] = camara.pr(c.x, c.z, vista.alto(c.x, c.z)),
      s = tam(c.z) * camara.cam.Z,
      a = c.ancho * 0.55 + 14;
    if (Math.abs(X - x) < a * s && Y < y + 14 * s && Y > y - 62 * s) return c;
  }
  return null;
}

export function crearCasa(taller: Taller): Herramienta {
  const { mundo, vista, frame, siguiente, numero } = taller,
    { casas, camino } = mundo;
  let empezo: Punta | null = null,
    /** The one that gets a floor, or the one that is going to be new, and why it cannot be there. */
    piso: Casa | null = null,
    nueva: Casa | null = null,
    no: string | null = null;

  function porQueNo(c: Casa): string | null {
    const { x, z } = c,
      cabe =
        enLaPagina(x - c.ancho * 0.6, z) &&
        enLaPagina(x + c.ancho * 0.6, z) &&
        enLaPagina(x, z + 50) &&
        enLaPagina(x, z - 40);
    if (!cabe) return T.outside;
    if (enFija(x, z + 30, c.ancho * 0.5 + 6)) return T.built;
    const pegada = (o: Casa): boolean =>
      Math.abs(o.x - x) < (o.ancho + c.ancho) / 2 + 34 && Math.abs(o.z - z) < 104;
    if (casas().some(pegada)) return T.near;
    if (camino().some((t) => fino(t.puntos).some((p) => enCasa(c, ...p, 6)))) return T.path;
    return null;
  }
  /** A tap rarely falls on a perfect place: the house slides to the nearest one that is free. */
  function buscarLugar({ x, z }: Punta): void {
    const id = siguiente(),
      estilo = ESTILOS.find((e) => e === frame.variant('casa')) ?? 'gema',
      c: Casa = { id, x, z: z - 4, ancho: ANCHOS[id % 4], pisos: 1, estilo };
    nueva = c;
    no = porQueNo(c);
    for (let r = 18; no && r <= 126; r += 18)
      for (let n = 0; n < 12; n++) {
        const a = (n * TAU) / 12,
          o = { ...c, x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r };
        if (porQueNo(o)) continue;
        nueva = o;
        no = null;
        return;
      }
  }
  const deUnPiso = (c: Casa): Dicho => (c.pisos < PISOS ? [T.floor] : [T.top, true]);

  return {
    sigue(q) {
      empezo ??= q;
      const quieta = Math.hypot(q.X - empezo.X, q.Y - empezo.Y) <= ARRASTRA;
      if (!quieta) empezo = { ...empezo, X: 1e6 };
      piso = quieta ? casaEn(taller, q) : null;
      if (piso) return deUnPiso(piso);
      buscarLugar(q);
      return no ? [no, true] : [T.new];
    },
    suelta() {
      const { aire } = vista;
      if (piso) {
        const { id, pisos } = piso;
        if (pisos >= PISOS) return [T.top, true];
        casas.update((l) => l.map((c) => (c.id === id ? { ...c, pisos: c.pisos + 1 } : c)));
        return true;
      }
      if (!nueva) return false;
      if (no) return [no, true];
      const c: Casa = { ...nueva, id: numero() };
      casas.update((l) => [...l, c]);
      if (mundo.abierto()) aire.soltar(c.x, c.z, vista.alto(c.x, c.z), [CREMA, '#9ccb95'], 8);
      return true;
    },
    olvida() {
      empezo = piso = nueva = no = null;
    },
    asoma(q) {
      const c = casaEn(taller, q);
      return c && deUnPiso(c);
    },
    tinta(c, P) {
      if (!nueva || piso) return;
      tintaDeCasa(c, P, nueva, vista.alto(nueva.x, nueva.z), no ? ROJA : undefined);
    },
    /** Faint, before it is folded. */
    idea(c) {
      if (!nueva || piso || no || !mundo.abierto()) return;
      const { camara, papel, recortes } = vista,
        { x, z } = nueva,
        [X, Y] = camara.pr(x, z, vista.alto(x, z)),
        dpr = camara.dpr(),
        s = tam(z) * camara.cam.Z * dpr,
        lado = x > camara.cam.x ? 1 : -1,
        r = papel.listo(recortes.casa({ ...nueva, lado, patas: null }));
      c.globalAlpha = 0.62;
      c.setTransform(s, 0, 0, s, X * dpr, Y * dpr);
      c.drawImage(r.frente, ...r.caja);
      c.globalAlpha = 1;
    },
  };
}
