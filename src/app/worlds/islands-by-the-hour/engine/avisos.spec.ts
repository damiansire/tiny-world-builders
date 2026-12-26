import { Frame } from '../../../kit/frame';
import { INICIO } from '../../floating-islands/engine/inicio';
import { islandsByTheHour } from '../world';
import { CODIGO, crearAvisos } from './avisos';
import { crearMundo } from './mundo';

describe('the notices of the hour', () => {
  let frame: Frame, t: number;
  beforeEach(() => {
    vi.useFakeTimers();
    frame = new Frame(islandsByTheHour);
    t = 0;
  });
  afterEach(() => {
    frame.destroy();
    vi.useRealTimers();
  });
  function abrir(inicio = INICIO) {
    const mundo = crearMundo(inicio),
      avisos = crearAvisos(mundo, frame, () => t);
    /** What is on the screen after so many seconds at an hour. */
    return (hora: number, segundos = 0.1): string | undefined => {
      mundo.hora.set(hora);
      for (let k = 0; k < Math.round(segundos * 10); k++) {
        avisos.avanzar(true, false);
        t += 0.1;
        vi.advanceTimersByTime(100);
      }
      return frame.notice()?.code;
    };
  }

  it('do not say that the windows light up where there are no houses', () => {
    expect(abrir()(20.8)).toBe(CODIGO.ventanas);
    frame.destroy();
    frame = new Frame(islandsByTheHour);
    expect(abrir({ ...INICIO, casas: [] })(20.8)).not.toBe(CODIGO.ventanas);
  });

  it('go away when the hour makes them false, and are told the next time', () => {
    const pasar = abrir();
    expect(pasar(23, 1)).toBe(CODIGO.luciernagas);
    expect(pasar(13, 0.2)).not.toBe(CODIGO.luciernagas);
    pasar(13, 12);
    expect(pasar(23, 1)).toBe(CODIGO.luciernagas);
  });

  it('are told once where the clock of the world goes slower than the one of the wall', () => {
    const mundo = crearMundo(INICIO),
      avisos = crearAvisos(mundo, frame, () => t);
    mundo.hora.set(20.8);
    let antes: string | undefined,
      veces = 0;
    for (let k = 0; k < 600; k++) {
      avisos.avanzar(true, false);
      t += 0.03;
      vi.advanceTimersByTime(100);
      const code = frame.notice()?.code;
      if (code === CODIGO.ventanas && antes !== code) veces++;
      antes = code;
    }
    expect(veces).toBe(1);
  });

  it('wait for another moment when what was built is told over them', () => {
    const pasar = abrir(),
      obra = { text: 'A bridge', code: '' };
    expect(pasar(23, 1)).toBe(CODIGO.luciernagas);
    frame.tell(obra);
    expect(pasar(23, 4)).toBe(obra.code);
    expect(pasar(23, 2)).toBe(CODIGO.luciernagas);
  });
});
