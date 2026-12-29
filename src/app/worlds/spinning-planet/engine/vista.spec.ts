import { DE_OBRA } from './lugares';
import { CELDAS, celda, celdaDe, distancia, vecinas } from './malla';
import { crearMundo, type Mundo } from './mundo';
import { crearTapar } from './tapar';
import { crearTiempos } from './tiempos';
import type { Casa } from './tipos';
import { dot, por, resta, tangente } from './vector';
import { crearVista, type Vista } from './vista';

describe('the frames of the planet', () => {
  let escena: HTMLElement,
    vista: Vista,
    /** How much of the pictures was taken, counting two hundred pixels by two hundred as one. */
    sacado = 0;
  let pedido: FrameRequestCallback | null = null,
    ms = 1000;
  /** One frame, when the test wants it. */
  const cuadro = (dura = 16): void => {
    const f = pedido!;
    pedido = null;
    f((ms += dura));
  };
  beforeEach(() => {
    // It takes as long as they are big, or a faster machine would take more of them in a frame.
    let reloj = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => ++reloj);
    const { transferToImageBitmap: sacar } = OffscreenCanvas.prototype;
    vi.spyOn(OffscreenCanvas.prototype, 'transferToImageBitmap').mockImplementation(function (
      this: OffscreenCanvas,
    ) {
      const son = (this.width * this.height) / 4e4;
      sacado += son;
      reloj += son;
      return sacar.call(this);
    });
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((f) => {
      pedido = f;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => void (pedido = null));
    escena = document.createElement('div');
    escena.style.cssText = 'position: fixed; inset: 0; width: 1000px; height: 640px';
    document.body.append(escena);
  });
  afterEach(() => {
    vista.destruir();
    escena.remove();
    vi.restoreAllMocks();
  });
  const calma = (si: boolean) =>
    vi
      .spyOn(window, 'matchMedia')
      .mockImplementation(
        (q) => ({ matches: si && q.includes('reduced-motion') }) as MediaQueryList,
      );
  function montar(mundo: Mundo): void {
    vista = crearVista(escena, mundo);
  }

  it('the first one has its pictures ready, from where the entrance begins', () => {
    for (const quieto of [false, true]) {
      calma(quieto);
      montar(crearMundo());
      sacado = 0;
      let antes = 0;
      while (!vista.empezo()) {
        antes += sacado;
        sacado = 0;
        cuadro();
      }
      const todas = antes + sacado;
      expect(todas).toBeGreaterThan(10);
      // What has just come in over the rim, and no more.
      expect(sacado).toBeLessThan(todas * (quieto ? 0.2 : 0.4));
      sacado = 0;
      cuadro();
      expect(sacado).toBeLessThan(quieto ? 0.01 : todas * 0.4);
      if (!quieto) vista.destruir();
    }
  });

  it('the planet comes in though a hand is already turning it', () => {
    montar(crearMundo());
    cuadro();
    vista.giro.agarrar(500, 320);
    for (let x = 500; x < 660 && !vista.empezo(); x += 4) {
      vista.giro.llevar(x, 320);
      cuadro();
    }
    expect(vista.empezo()).toBe(true);
  });

  it('paints again when the picture of who walks comes before the next frame', async () => {
    calma(true);
    montar(crearMundo());
    while (!vista.empezo()) cuadro();
    expect(vista.angie.falta()).toBe(true);
    await vi.waitUntil(() => !vista.angie.falta());
    const dibujar = vi.spyOn(vista.lienzo.getContext('2d')!, 'clearRect');
    cuadro();
    expect(dibujar).toHaveBeenCalled();
  });

  it('a house that grows behind a hill is painted once more when it is finished', () => {
    calma(false);
    const mundo = crearMundo({
      tierra: new Int8Array(CELDAS),
      camino: new Set(),
      casas: [],
      semillas: new Set(),
    });
    montar(mundo);
    while (!vista.empezo()) cuadro();
    for (let i = 0; i < 80; i++) cuadro(40);
    const { camara } = vista,
      hacia = camara.desver([0, 0, 1]),
      c = celda.findIndex(
        (n, q) => camara.cerca(n) > 0.35 && camara.cerca(n) < 0.6 && !DE_OBRA.has(q),
      ),
      casa: Casa = {
        id: 9,
        c,
        estilo: 'gema',
        ancho: 104,
        pisos: 4,
        giro: tangente(celda[c], hacia),
      };
    mundo.tierra.set(
      new Int8Array(CELDAS).map((_, k) => {
        const lejos = distancia(celda[k], celda[c]);
        return lejos > 65 && lejos < 150 && dot(resta(celda[k], celda[c]), hacia) > 0.03 ? 3 : 0;
      }),
    );
    expect(crearTapar(mundo, camara).deLugar(celda[c], c, 0)).toBe(3);
    for (let i = 0; i < 80; i++) cuadro(40);
    /** The pictures that are laid on the one of the ground, which is not on the page. */
    let puestas = 0;
    const { drawImage } = CanvasRenderingContext2D.prototype;
    vi.spyOn(CanvasRenderingContext2D.prototype, 'drawImage').mockImplementation(function (
      this: CanvasRenderingContext2D,
      ...que: unknown[]
    ) {
      if (!this.canvas.isConnected && que[0] instanceof ImageBitmap) puestas++;
      (drawImage as (...q: unknown[]) => void).apply(this, que);
    });
    mundo.casas.set([casa]);
    for (let i = 0; i < 49; i++) cuadro(40);
    expect(puestas).toBe(0);
    for (let i = 0; i < 20; i++) cuadro(40);
    expect(puestas).toBe(1);
  });

  it('a hill cuts who walks behind it, and nothing of it is painted again', () => {
    calma(true);
    const mundo = crearMundo({
      tierra: new Int8Array(CELDAS),
      camino: new Set(),
      casas: [],
      semillas: new Set(),
    });
    montar(mundo);
    while (!vista.empezo()) cuadro();
    const { camara, angie } = vista,
      { cam } = camara,
      hacia = camara.desver([0, 0, 1]),
      // Towards the top, where the rim is in sight.
      c = celda.findIndex((n, q) => {
        const [x, y, z] = camara.en(n, 0);
        return z > 0.2 && z < 0.3 && y < cam.H / 2 && Math.abs(x - cam.cx) < 100 && !DE_OBRA.has(q);
      }),
      // One hill in front, so near that what hides her is its wall, and another one behind, with trees.
      cerro = new Int8Array(CELDAS).map((_, k) => {
        const lejos = distancia(celda[k], celda[c]);
        return lejos > 65 && lejos < 130 && Math.abs(dot(resta(celda[k], celda[c]), hacia)) > 0.08
          ? 2
          : 0;
      }),
      ctx = vista.lienzo.getContext('2d')!,
      foto = (): Uint8ClampedArray => {
        for (let i = 0; i < 20; i++) {
          cam.ver++;
          cuadro(40);
        }
        return ctx.getImageData(0, 0, cam.W, cam.H).data;
      };
    vi.spyOn(angie, 'dibujar').mockImplementation((en) => {
      const [x, y] = camara.en(angie.en.n, 0),
        { E } = cam;
      en.setTransform(1, 0, 0, 1, 0, 0);
      en.fillStyle = '#f0f';
      en.fillRect(x - 40 * E, y - 70 * E, 80 * E, 80 * E);
    });
    mundo.tierra.set(cerro);
    mundo.semillas.set(
      new Set(
        celda.flatMap((n, k) => (cerro[k] && camara.cerca(n) < camara.cerca(celda[c]) ? [k] : [])),
      ),
    );
    mundo.camino.set(new Set([c, vecinas[c].find((v) => !cerro[v])!]));
    const con = foto(),
      { n } = angie.en;
    expect(crearTapar(mundo, camara).deLugar(n, celdaDe(n), 0)).toBeGreaterThan(0);
    // The same without her: she is on the other side of the planet.
    vi.spyOn(angie, 'mover').mockImplementation(() => undefined);
    angie.en.n = por(n, -1);
    const sin = foto(),
      [x, y] = camara.en(n, 0),
      pie = 4 * (cam.W * Math.round(y) + Math.round(x));
    expect(con.slice(pie, pie + 3)).toEqual(sin.slice(pie, pie + 3));
    let asoma = 0,
      otras = 0;
    for (let i = 0; i < con.length; i += 4)
      if (con[i] === 255 && !con[i + 1] && con[i + 2] === 255) asoma++;
      // What is not her stays, without a shadow, or is mixed with her on the edge.
      else if (con[i] < sin[i] - 2 || con[i + 1] > sin[i + 1] + 2 || con[i + 2] < sin[i + 2] - 2)
        otras++;
    expect(asoma).toBeGreaterThan(0);
    expect(otras).toBe(0);
  });

  it('what was shaken and is not painted any more does not keep them all busy', () => {
    calma(false);
    montar(crearMundo());
    const t = crearTiempos(() => false);
    t.golpear('casa1');
    t.avanzar(0.3);
    expect(t.temblando()).toBe(true);
    expect(t.estira('casa1')).not.toBe(1);
    t.avanzar(0.5);
    expect(t.temblando()).toBe(false);
    expect(t.estira('casa1')).toBe(1);
  });
});
