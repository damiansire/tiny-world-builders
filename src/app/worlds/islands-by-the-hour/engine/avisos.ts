/* What the hour makes appear, told once with the line of `mundo.ts` that makes it. */
import { NoticeQueue } from '../../../kit/notice-queue';
import type { Frame, Notice } from '../../../kit/frame';
import { TEXTS } from '../texts';
import { HORA_DEL_INICIO, type Mundo } from './mundo';

type Suceso = keyof typeof TEXTS.notices;
/** The ones that say more go first. */
export const CODIGO = {
  rayos: 'rayos = computed(() => ({ fuerza: luz().rayoA, desde: astro(), tapan: tapan() }))',
  ventanas: 'encendidas = computed(() => (oscuro() > 0.3 ? casasDePie() : []))',
  luciernagas: 'luciernagas = computed(() => (esDeNoche() ? entreLasPlantas(plantas()) : []))',
  reflejo: 'reflejo = computed(() => ({ agua: mojado(), color: luz().agua }))',
  sombra: 'sombra = computed(() => haciaDondeCae(astro(), luz().largo))',
  tapa: 'tapan = computed(() => ({ islas: islas(), casas: casasDePie(), plantas: plantas() }))',
} as const satisfies Record<Suceso, string>;

/** In seconds: what was on the screen less than this was not read. */
const SE_LEE = 3;

export function crearAvisos(mundo: Mundo, frame: Frame, ahora: () => number) {
  const sucesos = Object.keys(CODIGO) as Suceso[],
    avisos = Object.fromEntries(
      sucesos.map((k) => [k, { text: TEXTS.notices[k], code: CODIGO[k] }]),
    ) as Record<Suceso, Notice>,
    cola = new NoticeQueue(frame, avisos, ahora),
    deAntes = new Set(mundo.casas().map((c) => c.c));
  let fueDeDia = false,
    dicho: { readonly que: Suceso; readonly desde: number } | null = null;

  const entre = (a: number, b: number) => mundo.hora() > a && mundo.hora() < b;
  /** What it says is on the screen now. */
  const SE_VE: Readonly<Record<Suceso, () => boolean>> = {
    rayos: () => mundo.rayos().fuerza > 0.2,
    ventanas: () => mundo.encendidas().length > 0,
    luciernagas: () => mundo.luciernagas().length > 0,
    reflejo: () => mundo.agua().length > 0,
    sombra: () => true,
    tapa: () => mundo.casas().some((c) => !deAntes.has(c.c)),
  };
  /** The moment to tell it. */
  const TOCA: Readonly<Record<Suceso, () => boolean>> = {
    rayos: () => fueDeDia && entre(17.2, 19),
    ventanas: () => mundo.oscuro() > 0.8 && !mundo.esDeNoche(),
    luciernagas: () => true,
    reflejo: () => entre(7, 12),
    sombra: () => Math.abs(mundo.hora() - HORA_DEL_INICIO) > 0.25,
    tapa: () => true,
  };
  const pasa = (k: Suceso) => SE_VE[k]() && TOCA[k]();

  /** The hour goes on, and building has notices of its own, that come over these ones. */
  function mirar(): void {
    const k = sucesos.find((q) => frame.notice() === avisos[q]);
    if (k !== dicho?.que) {
      // The one that ended by itself was read, however slow the clock of the world goes.
      const cortado = dicho && (frame.notice() || !SE_VE[dicho.que]());
      if (dicho && cortado && ahora() - dicho.desde < SE_LEE) cola.again(dicho.que);
      dicho = k ? { que: k, desde: ahora() } : null;
    }
    if (k && !SE_VE[k]()) frame.tell(avisos[k], 0);
  }
  return {
    /** Once in each frame. Nothing of the hour is told until somebody moves it. */
    avanzar(movida: boolean, ocupada: boolean): void {
      fueDeDia ||= movida && entre(7, 16);
      mirar();
      // It waited for its turn, and the hour may be another one by now.
      cola.forget(({ what }) => !pasa(what));
      for (const k of sucesos) if ((movida || k === 'tapa') && pasa(k)) cola.add(k);
      cola.advance(ocupada || !!frame.notice());
    },
  };
}
