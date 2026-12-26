/* Where the world is seen from. Places are in units of the world, already flattened: `sy` is y * K - z. */
import { limitar } from '../../../drawings/azar';

const LIMITE = { x: 1650, y: 700 };
export type Camara = ReturnType<typeof crearCamara>;

export function crearCamara() {
  /** `va` is where it is going, and `cam`, where it is. */
  const cam = { x: 62, y: 6, e: 1 },
    va = { ...cam };
  let w = 0,
    h = 0,
    lejos = 1,
    acercada = 0;

  function mover(dx: number, dy: number, ya = false): void {
    va.x = limitar(va.x + dx, -LIMITE.x, LIMITE.x);
    va.y = limitar(va.y + dy, -LIMITE.y, LIMITE.y);
    if (ya) {
      cam.x = va.x;
      cam.y = va.y;
    }
  }
  return {
    cam: cam as Readonly<typeof cam>,
    va: va as Readonly<typeof va>,
    LIMITE,
    tamano: () => ({ w, h }),
    /** The scale at which the first world is seen whole. */
    lejos: () => lejos,
    /** When it last went nearer or farther. */
    acercada: () => acercada,
    aMundo: (px: number, py: number) => ({
      x: (px - w / 2) / cam.e + cam.x,
      sy: (py - h / 2) / cam.e + cam.y,
    }),
    mover,
    /** It stays where it is: what the hand grabs does not go on sliding under it. */
    parar(): void {
      Object.assign(va, cam);
    },
    acercar(f: number, px: number, py: number, ya = false): void {
      const e = limitar(va.e * f, lejos * 0.62, 2.1),
        antes = va.e;
      va.x += (px - w / 2) * (1 / antes - 1 / e);
      va.y += (py - h / 2) * (1 / antes - 1 / e);
      va.e = e;
      mover(0, 0);
      if (ya) Object.assign(cam, va);
      acercada = performance.now();
    },
    medir(ancho: number, alto: number): void {
      const primera = !w;
      w = ancho;
      h = alto;
      lejos =
        w < 700 ? limitar(h / 1150, 0.5, 0.7) : limitar(Math.min(h / 1010, w / 2330), 0.5, 1.5);
      if (!primera) return;
      cam.e = va.e = lejos;
      if (w < 700) {
        cam.x = va.x = -130;
        cam.y = va.y = 40;
      }
    },
    /** One step towards where it is going. Says whether it moved. */
    avanzar(dt: number): boolean {
      const f = 1 - Math.exp(-dt * 14),
        falta = Math.abs(va.x - cam.x) + Math.abs(va.y - cam.y) + Math.abs(va.e - cam.e) * 900;
      if (falta <= 0.05) return false;
      cam.e += (va.e - cam.e) * f;
      cam.x += (va.x - cam.x) * f;
      cam.y += (va.y - cam.y) * f;
      if (falta < 0.4) Object.assign(cam, va);
      return true;
    },
  };
}
