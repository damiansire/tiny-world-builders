/* How the planet turns: where the hand wants it, the push that is left when it lets go, and the entrance. */
import { limitar } from '../../../drawings/azar';
import { escala, type Camara } from './camara';
import { C, mezcla } from './mapa';

/** The first time, the planet arrives turning. */
const ENTRA = 1.9;
const CERCA = 1.9,
  LEJOS = 0.72;
export type Giro = ReturnType<typeof crearGiro>;

export function crearGiro({ cam, encuadrar }: Camara, quieto: () => boolean) {
  const va = { u: 0, v: 0, zoom: 1 },
    impulso = { u: 0, v: 0 },
    antes = { u: 0, v: 0 };
  let entrada = quieto() ? ENTRA : 0,
    agarrado = false,
    puesto = false;

  /** Where it is looked at from the first time, for each size of screen. */
  function primera(W: number, H: number): void {
    puesto = true;
    const angosta = W < 640;
    va.u = (angosta ? 28.8 : 29.6) * C;
    va.v = (angosta ? 15.4 : H < 1000 ? 13.2 : 13.8) * C;
    va.zoom = angosta ? 0.8 : 1;
    Object.assign(antes, { u: va.u, v: va.v });
    encuadrar(va.u, va.v, va.zoom, W, H);
  }
  /** Nobody waits for the end of the entrance: it stops where it is, with the ground still under the hand. */
  const llegar = (): void => {
    if (entrada < ENTRA && puesto) va.v = antes.v = cam.v;
    entrada = ENTRA;
  };
  return {
    agarrado: () => agarrado,
    /** It is still going fast: nothing can be pointed at. */
    corre: () => Math.hypot(impulso.u, impulso.v) > 60,
    llegar,
    agarrar(si: boolean): void {
      agarrado = si;
      if (si) impulso.u = impulso.v = 0;
    },
    /** The ground goes with the hand, that is at the height `y` of the scene: far away it moves faster. */
    arrastrar(dx: number, dy: number, y: number): void {
      llegar();
      const hondo = limitar(0.42 + (0.5 * y) / cam.H, 0.42, 0.9);
      va.u -= dx / cam.S;
      va.v += dy / (cam.S * hondo);
    },
    /** The view goes over the ground, in pixels: up is further. */
    mover(dx: number, dy: number): void {
      llegar();
      va.u += dx / cam.S;
      va.v -= dy / (cam.S * 0.7);
    },
    acercar(f: number): void {
      llegar();
      const minimo = Math.max(LEJOS, cam.W / 2560 / escala(cam.W, cam.H));
      va.zoom = limitar(va.zoom * f, minimo, Math.max(minimo, CERCA));
    },
    /** `real` is what passed since the last frame, even when it was too long to be drawn as it was. */
    avanzar(dt: number, real: number, W: number, H: number): void {
      if (!puesto) primera(W, H);
      if (agarrado && dt > 0) {
        const q = Math.min(1, dt * 22),
          tope = 2600 / cam.zoom;
        impulso.u = mezcla(impulso.u, limitar((va.u - antes.u) / dt, -tope, tope), q);
        impulso.v = mezcla(impulso.v, limitar((va.v - antes.v) / dt, -tope, tope), q);
      } else if (!agarrado) {
        const f = Math.exp(-dt * 4.2);
        impulso.u *= f;
        impulso.v *= f;
        if (quieto() || Math.hypot(impulso.u, impulso.v) < 3) impulso.u = impulso.v = 0;
        va.u += impulso.u * dt;
        va.v += impulso.v * dt;
      }
      antes.u = va.u;
      antes.v = va.v;
      const pega = 1 - Math.exp(-dt * (agarrado ? 34 : 13)),
        sigue = (a: number, b: number, cerca: number) =>
          Math.abs(b - a) < cerca ? b : a + (b - a) * pega;
      let v = sigue(cam.v, va.v, 0.05);
      if (entrada < ENTRA) {
        // A page that is still waking up does not eat the entrance.
        if (real < 0.13) entrada += real;
        v = va.v - 640 * (1 - Math.min(1, entrada / ENTRA)) ** 3;
      }
      encuadrar(sigue(cam.u, va.u, 0.05), v, sigue(cam.zoom, va.zoom, 0.0005), W, H);
    },
  };
}
