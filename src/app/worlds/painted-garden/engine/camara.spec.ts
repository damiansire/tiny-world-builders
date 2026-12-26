import { crearArrastre } from './arrastre';
import { crearCamara } from './camara';

function nueva() {
  const camara = crearCamara();
  camara.medir(900, 600, 1);
  return camara;
}

describe('the camera', () => {
  it('keeps under the hand what the hand holds', () => {
    const camara = nueva(),
      [x, y] = camara.aMundo(500, 300);
    camara.arrastrar(-60, 25);
    expect(camara.aMundo(440, 325)[0]).toBeCloseTo(x, 6);
    expect(camara.aMundo(440, 325)[1]).toBeCloseTo(y, 6);
  });

  it('gets closer to what is under the pointer', () => {
    const camara = nueva(),
      [x, y] = camara.aMundo(200, 150);
    camara.acercar(1.5, 200, 150);
    for (let k = 0; k < 90; k++) camara.avanzar(1 / 60, false);
    expect(camara.aumento()).toBeCloseTo(1.5, 2);
    expect(camara.aMundo(200, 150)[0]).toBeCloseTo(x, 1);
    expect(camara.aMundo(200, 150)[1]).toBeCloseTo(y, 1);
  });

  it('keeps what is between two fingers, that send two events in one frame', () => {
    const camara = nueva(),
      dedos = crearArrastre(camara),
      [x, y] = camara.aMundo(300, 200);
    dedos.agarrar({ x: 300, y: 200, d: 100 });
    for (let k = 1; k <= 10; k++) {
      dedos.llevar({ x: 297, y: 200, d: 94 + k * 12 }, k * 16);
      dedos.llevar({ x: 300, y: 200, d: 100 + k * 12 }, k * 16 + 8);
      camara.avanzar(1 / 60, false);
    }
    expect(camara.aumento()).toBeCloseTo(2.2, 2);
    expect(camara.aMundo(300, 200)[0]).toBeCloseTo(x, 1);
    expect(camara.aMundo(300, 200)[1]).toBeCloseTo(y, 1);
  });

  it('stops under the hand that takes it while it was getting closer', () => {
    const camara = nueva();
    camara.acercar(1.8, 200, 150);
    camara.avanzar(1 / 60, false);
    const [x, y] = camara.aMundo(600, 400);
    crearArrastre(camara).agarrar({ x: 600, y: 400, d: 1 });
    for (let k = 0; k < 60; k++) camara.avanzar(1 / 60, false);
    expect(camara.aMundo(600, 400)[0]).toBeCloseTo(x, 6);
    expect(camara.aMundo(600, 400)[1]).toBeCloseTo(y, 6);
  });

  it('gets closer on any screen, and a window that changes its size does not make it jump', () => {
    for (const [W, H, dpr] of [
      [390, 720, 2],
      [900, 600, 1],
      [2056, 1329, 2],
      [2560, 1440, 2],
    ]) {
      const camara = crearCamara();
      camara.medir(W, H, dpr);
      camara.medir(W - 60, H - 40, dpr);
      expect(camara.aumento()).toBeCloseTo(1, 6);
      camara.acercar(1.5, W / 2, H / 2, true);
      expect(camara.aumento()).toBeGreaterThan(1.2);
    }
  });

  it('looks to the right when it is asked to go to the right, exactly that much', () => {
    const camara = nueva(),
      { x, z } = camara.cam;
    camara.correr(90, 0);
    for (let k = 0; k < 90; k++) camara.avanzar(1 / 60, false);
    expect((camara.cam.x - x) * z).toBeCloseTo(90, 0);
  });

  it('goes as far with few frames as with many when it is thrown', () => {
    const [lenta, rapida] = [30, 120].map((fps) => {
      const camara = nueva();
      camara.soltar(-500, 0);
      for (let k = 0; k < fps * 2; k++) camara.avanzar(1 / fps, false);
      return camara.cam.x;
    });
    expect(rapida).toBeGreaterThan(50);
    expect(Math.abs(lenta - rapida)).toBeLessThan(rapida * 0.15);
  });

  it('is not thrown by two events that come together when a still hand lets go', () => {
    const camara = nueva(),
      mano = crearArrastre(camara),
      { x } = camara.cam;
    mano.agarrar({ x: 300, y: 200, d: 1 });
    mano.llevar({ x: 302, y: 200, d: 1 }, 500);
    mano.llevar({ x: 299, y: 200, d: 1 }, 500.1);
    mano.soltar(501);
    for (let k = 0; k < 120; k++) camara.avanzar(1 / 60, false);
    expect(Math.abs(camara.cam.x - x) * camara.cam.z).toBeLessThan(60);
  });

  it('never loses the planet', () => {
    const camara = nueva();
    camara.arrastrar(9e5, 9e5);
    expect(Math.hypot(camara.cam.x, camara.cam.y)).toBeLessThan(1150);
    camara.acercar(0.01, 0, 0, true);
    camara.avanzar(1 / 60, false);
    expect(Math.hypot(camara.cam.x, camara.cam.y)).toBeLessThan(1);
  });
});
