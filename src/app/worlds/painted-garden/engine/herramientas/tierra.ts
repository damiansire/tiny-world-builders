/* The ground is not painted: it is pulled. Up, a hill rises. Down, it sinks until the water comes in. */
import { limitar } from '../../../../drawings/azar';
import { TEXTS } from '../../texts';
import { SUELTO } from '../planeta';
import { NIVEL, R, en, lejos } from '../suelo';
import type { Lugar, Tiron } from '../tipos';
import { anillo, type Dicho, type Herramienta, type Taller } from './herramienta';

/** How far the hand goes for each unit, how high and how deep one pull gets, and what is too little. */
const RINDE = 1.5,
  SUBE = 120,
  BAJA = -78,
  NADA = 6;
/** The planet follows the hand at the pace at which its ground is painted. */
const CADA_MS = 38;
/** How far from the pull things shake. */
const SACUDE = 160;
const POLVO = '#d2b086';

/** Why the ground does not move there. */
const porQueNo = ({ x, y }: Lugar): string | null =>
  Math.hypot(x, y) > R - 60 ? TEXTS.land.edge : en(SUELTO, x, y) < 0.35 ? TEXTS.land.built : null;

export function crearTierra({ mundo: { tierra, terreno }, vista }: Taller): Herramienta {
  let tira: {
    readonly x: number;
    readonly y: number;
    /** Where the hand took it, in the drawing. */
    readonly sy: number;
    readonly antes: readonly Tiron[];
    readonly no: string | null;
    pide: number;
    alto: number;
  } | null = null;
  let puesto = -Infinity,
    conPolvo = 0;

  function aplicar(): void {
    if (!tira || tira.pide === tira.alto) return;
    const { x, y, pide: alto, antes } = tira;
    puesto = performance.now();
    tira.alto = alto;
    tierra.set(Math.abs(alto) < NADA ? antes : [...antes, { x, y, alto }]);
    if (Math.abs(alto - conPolvo) <= 3 || Math.random() > 0.3) return;
    conPolvo = alto;
    const px = x + (Math.random() - 0.5) * 120,
      py = y + (Math.random() - 0.5) * 90;
    vista.motas.polvo(px, vista.seVe(px, py), 1, POLVO);
  }

  return {
    pasa({ x, y, sy }) {
      if (!tira) {
        tira = { x, y, sy, antes: tierra(), no: porQueNo({ x, y }), pide: 0, alto: 0 };
        conPolvo = 0;
        vista.tirar(!tira.no);
      } else if (!tira.no)
        tira.pide = Math.trunc(limitar((tira.sy - sy) * RINDE, BAJA, SUBE) / 2) * 2;
    },
    avanza() {
      if (performance.now() - puesto >= CADA_MS) aplicar();
    },
    suelta() {
      aplicar();
      if (!tira || Math.abs(tira.alto) < NADA) return;
      const { x, y } = tira;
      vista.ondas.echar(x, y, 60, 300);
      for (const o of vista.cosas())
        if (lejos(o.x, o.y, x, y) < SACUDE) vista.tiempos.sacudir(o.clave, 0.7);
    },
    olvida() {
      tira = null;
      vista.tirar(false);
    },
    marca(ctx, { x, y }, pulsada) {
      if (!pulsada) anillo(ctx, x, vista.seVe(x, y), 84, !porQueNo({ x, y }));
    },
    muestra(_ctx, q): Dicho | null {
      const no = tira ? tira.no : porQueNo(q),
        T = TEXTS.land;
      if (no) return [no, true];
      if (!tira || Math.abs(tira.alto) < NADA) return [T.how];
      if (tira.alto > 0) return [T.up];
      return [en(terreno(), tira.x, tira.y) < NIVEL ? T.water : T.down];
    },
  };
}
