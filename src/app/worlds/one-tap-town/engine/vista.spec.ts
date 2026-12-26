import { cajaDeCaida } from './agua';
import { INICIO, LUGARES } from './inicio';
import { crearLugares } from './lugares';
import { crearMundo } from './mundo';
import type { Escrito } from './tipos';
import { crearVista } from './vista';

const W = 1200,
  H = 700;
/** In pixels: how much of a thing is still on the screen when almost all of it is out. */
const TIRA = 50;

describe('the view of the town', () => {
  let limpiar: (() => void)[] = [];
  beforeEach(() => {
    // Nothing sways: two pictures of the same place are the same.
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  });
  afterEach(() => {
    limpiar.forEach((f) => f());
    limpiar = [];
    vi.restoreAllMocks();
  });

  function montar(escrito: Escrito = INICIO) {
    const escena = document.createElement('div');
    escena.style.cssText = `position: fixed; inset: 0; width: ${W}px; height: ${H}px`;
    document.body.append(escena);
    const vista = crearVista(escena, crearMundo(escrito));
    limpiar.push(() => (vista.destruir(), escena.remove()));
    return vista;
  }

  /** A clock that is ours: it goes on by `n` frames, and it is the same in a slow computer. */
  function reloj(): (n: number) => void {
    let cuadro: FrameRequestCallback = () => undefined,
      ms = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => ms);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((f) => {
      cuadro = f;
      return 1;
    });
    return (n) => {
      while (n-- > 0) cuadro((ms += 16));
    };
  }

  it('shows a thing until all of it is out of the screen', { timeout: 60_000 }, async () => {
    const pasan = reloj(),
      { camara, lienzo, oleada } = montar(),
      lugares = crearLugares(),
      { cam } = camara,
      pinta = vi.spyOn(lienzo.getContext('2d')!, 'clearRect'),
      caidas = oleada.vistas.flatMap(({ c, d }) => d.alVacio.map((k) => cajaDeCaida(c, k))),
      obras = LUGARES.map((l) => lugares.caja(l, INICIO[l.celdas[0]].nivel));
    /** What is on the screen when a frame goes by with nothing to paint: all of it is there, and sharp. */
    const mirar = (): Uint8ClampedArray => {
      for (let n = 0; n < 500; n++) {
        pinta.mockClear();
        pasan(1);
        if (!pinta.mock.calls.length) return lienzo.getContext('2d')!.getImageData(0, 0, W, H).data;
      }
      throw new Error('It never rests');
    };
    await vi.waitUntil(() => lugares.listos() === LUGARES.length, { timeout: 30_000 });
    pasan(60);
    camara.acercar(3, W / 2, H / 2);
    expect(caidas.length).toBeGreaterThan(0);
    const malas: string[] = [];
    let miradas = 0;
    for (const { x, y, w, h } of [...obras, caidas[0]]) {
      const enElMedio = camara.aPantalla([x + w / 2, y + h / 2]);
      camara.mover(Math.round(W / 2 - enElMedio[0]), Math.round(H / 2 - enElMedio[1]));
      const [px, py] = camara.aPantalla([x, y]).map(Math.round),
        [pw, ph] = [Math.round(w * cam.z), Math.round(h * cam.z)],
        entera = mirar(),
        { x: x0, y: y0 } = cam;
      for (const [dx, dy] of [
        [TIRA - px - pw, 0],
        [W - TIRA - px, 0],
        [0, TIRA - py - ph],
        [0, H - TIRA - py],
      ]) {
        camara.mover(dx, dy);
        const llego = Math.hypot((x0 - cam.x) * cam.z - dx, (y0 - cam.y) * cam.z - dy) < 0.01;
        if (llego) {
          const corrida = mirar();
          let distintos = 0;
          for (let a = Math.max(0, px + dx); a < Math.min(W, px + pw + dx); a++)
            for (let b = Math.max(0, py + dy); b < Math.min(H, py + ph + dy); b++) {
              const [i, j] = [(b * W + a) * 4, ((b - dy) * W + a - dx) * 4];
              if ([0, 1, 2, 3].some((k) => Math.abs(corrida[i + k] - entera[j + k]) > 40))
                distintos++;
            }
          miradas++;
          // A dot here and there is how the browser rounds.
          if (distintos > 12) malas.push(`${Math.round(x)}, ${Math.round(y)}: ${dx}, ${dy}`);
        }
        camara.mover((cam.x - x0) * cam.z, (cam.y - y0) * cam.z);
      }
    }
    expect(malas).toEqual([]);
    expect(miradas).toBeGreaterThan(10);
  });

  /** Near a full town. */
  function deCerca() {
    const fotos = { sacadas: 0, vivas: 0 },
      sacar = OffscreenCanvas.prototype.transferToImageBitmap,
      cerrar = ImageBitmap.prototype.close,
      pasan = reloj();
    vi.spyOn(OffscreenCanvas.prototype, 'transferToImageBitmap').mockImplementation(function (
      this: OffscreenCanvas,
    ) {
      fotos.sacadas++;
      fotos.vivas++;
      return sacar.call(this);
    });
    vi.spyOn(ImageBitmap.prototype, 'close').mockImplementation(function (this: ImageBitmap) {
      fotos.vivas--;
      cerrar.call(this);
    });
    const { camara } = montar(INICIO.map((m) => (m.que ? m : { ...m, que: 'casa', pisos: 1 })));
    pasan(60);
    camara.acercar(4, W / 2, H / 2);
    pasan(60);
    return { camara, fotos, pasan };
  }

  it('lets go of the pictures that a walk leaves behind', () => {
    const { camara, fotos, pasan } = deCerca(),
      alEmpezar = fotos.vivas;
    // It ends where it began, and it goes so slowly that nothing is missing when it rests.
    for (const [dx, dy] of [
      [-1, 0],
      [0, -1],
      [1, 0],
      [0, 1],
    ]) {
      // prettier-ignore
      for (let k = 0; k < 40; k++) {
        camara.mover(dx * 20, dy * 12);
        pasan(1);
      }
      pasan(30);
    }
    // Only the stamps of the plants that it met are new.
    expect(fotos.vivas).toBeLessThan(alEmpezar + 15);
  });

  it('takes the pictures again as soon as the view rests even nearer', () => {
    const { camara, fotos, pasan } = deCerca(),
      antes = fotos.sacadas;
    camara.acercar(1.3, W / 2, H / 2);
    pasan(5);
    expect(fotos.sacadas).toBe(antes);
    pasan(10);
    expect(fotos.sacadas).toBeGreaterThan(antes + 15);
  });
});
