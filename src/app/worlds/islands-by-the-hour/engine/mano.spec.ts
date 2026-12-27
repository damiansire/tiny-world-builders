import { Frame } from '../../../kit/frame';
import { islandsByTheHour } from '../world';
import { CODIGO } from './avisos';
import { crearMano } from './mano';
import { crearMundo } from './mundo';
import { crearVista } from './vista';

describe('the hand on the hours', () => {
  let end: () => void;
  afterEach(() => end());
  function open() {
    const stage = document.createElement('div');
    stage.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(stage);
    const frame = new Frame(islandsByTheHour),
      mundo = crearMundo(),
      vista = crearVista(stage, mundo),
      mano = crearMano(mundo, vista, frame),
      { lienzo } = vista;
    // A pointer that no hand moves cannot be captured.
    lienzo.setPointerCapture = () => undefined;
    end = () => {
      mano.destroy();
      frame.destroy();
      stage.remove();
    };
    const send = (type: string, buttons: number, mas: PointerEventInit = {}) =>
      lienzo.dispatchEvent(
        new PointerEvent('pointer' + type, {
          clientX: 500,
          clientY: 60,
          pointerId: 1,
          pointerType: 'mouse',
          // It moves the view: what is built has notices of its own.
          button: 2,
          buttons,
          ...mas,
        }),
      );
    /** The windows light up, and it is told if the hand is free. */
    const seCuenta = async () => {
      mano.dial!.set(20.8);
      await vi.waitFor(() => expect(frame.notice()?.code).toBe(CODIGO.ventanas), { timeout: 5000 });
    };
    return { send, seCuenta };
  }

  it('is free when a finger was cancelled', async () => {
    const { send, seCuenta } = open();
    send('down', 1, { pointerId: 7, pointerType: 'touch' });
    send('cancel', 0, { pointerId: 7, pointerType: 'touch' });
    await seCuenta();
  }, 20000);

  it('is free when the button was let go, although nobody saw it', async () => {
    const { send, seCuenta } = open();
    send('down', 2);
    send('move', 0);
    await seCuenta();
  }, 20000);
});
