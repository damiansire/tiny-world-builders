import { Frame } from '../../../kit/frame';
import { TEXTS } from '../texts';
import { floatingIslands } from '../world';
import { CODIGO, contar, crearAvisos } from './avisos';
import { crearMundo, type Mundo } from './mundo';

describe('the notices of the islands', () => {
  let frame: Frame, fin: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
    frame = new Frame(floatingIslands);
  });
  afterEach(() => {
    fin();
    frame.destroy();
    vi.useRealTimers();
  });
  /** All the paths of the beginning in one stroke, and what is on the screen after so many seconds. */
  function abrir() {
    const mundo = crearMundo(),
      { camino } = mundo.foto(),
      avisos = crearAvisos(mundo, frame);
    fin = avisos.destruir;
    mundo.camino.set([]);
    const antes = mundo.foto();
    return {
      trazar(): void {
        const cuenta = contar(mundo);
        mundo.camino.set(camino);
        avisos.comparar(cuenta, false);
      },
      deshacer: () => mundo.volver(antes),
      pasan(segundos: number): string | undefined {
        vi.advanceTimersByTime(segundos * 1000);
        return frame.notice()?.code;
      },
    };
  }

  it('come one after the other, while what they say is there', () => {
    const { trazar, pasan } = abrir();
    trazar();
    const primero = pasan(0.1),
      segundo = pasan(4);
    expect([primero, segundo]).toEqual([CODIGO.colgante, CODIGO.puente]);
  });

  it('are not told when what they say was undone, and are told the next time', () => {
    const { trazar, deshacer, pasan } = abrir();
    trazar();
    const primero = pasan(0.1);
    deshacer();
    expect(pasan(4)).toBe(primero);
    expect(pasan(4)).toBeUndefined();
    trazar();
    expect(pasan(0.1)).toBe(CODIGO.puente);
  });

  /** A world that only has these plants. The willow is told first, and the others wait. */
  function plantar() {
    let plantas: readonly { clave: string; tipo: 'sauce' | 'junco' | 'pino' | 'helecho' }[] = [];
    const nada = () => [],
      mundo = {
        ...{ islas: nada, colgantes: nada, vecinos: nada, puentes: nada, escaleras: nada },
        ...{ cascadas: nada, plazas: nada, guirnaldas: nada, faroles: nada },
        plantas: () => plantas,
      } as unknown as Mundo,
      avisos = crearAvisos(mundo, frame);
    fin = avisos.destruir;
    return {
      hay(...son: typeof plantas): void {
        const cuenta = contar(mundo);
        plantas = son;
        avisos.comparar(cuenta, false);
      },
      deshacer: () => (plantas = []),
      dice(segundos: number): string | undefined {
        vi.advanceTimersByTime(segundos * 1000);
        return frame.notice()?.text;
      },
    };
  }
  const sauce = { clave: 's1', tipo: 'sauce' } as const,
    junco = { clave: 's2', tipo: 'junco' } as const,
    otro = { clave: 's3', tipo: 'junco' } as const,
    pino = { clave: 's4', tipo: 'pino' } as const,
    helecho = { clave: 's5', tipo: 'helecho' } as const;

  it('are told when it was undone and made again somewhere else before their turn', () => {
    const { hay, deshacer, dice } = plantar();
    hay(sauce, junco);
    expect(dice(1)).toBe(TEXTS.notices.sauce);
    deshacer();
    hay(otro);
    expect(dice(3.1)).toBe(TEXTS.notices.junco);
  });

  it.each(['before', 'by the same gesture'])(
    'do not lose their place to what went away %s',
    (como) => {
      const { hay, deshacer, dice } = plantar();
      hay(sauce);
      // These two fill the queue.
      hay(sauce, junco, pino);
      if (como === 'before') deshacer();
      hay(helecho);
      expect(dice(4.1)).toBe(TEXTS.notices.helecho);
    },
  );

  it('are told when only the first one of two went away', () => {
    const { hay, dice } = plantar();
    hay(sauce, junco);
    hay(sauce, junco, otro);
    hay(sauce, otro);
    expect(dice(4.1)).toBe(TEXTS.notices.junco);
  });
});
