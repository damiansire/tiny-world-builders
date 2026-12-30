/*
 * Where the eye goes: behind the ship when it sails, and over the ground when something is being built. It also
 * looks along the ball and not at a map, so it carries its direction with it as the ship does.
 */
import { limitar } from '../../../drawings/azar';
import type { Camara } from './camara';
import {
  R,
  aLaIzquierda,
  cruz,
  girar,
  giroDe,
  hacia,
  ir,
  lejos,
  llevar,
  mas,
  medio,
  mezcla,
  por,
  unidad,
  type V3,
} from './esfera';
import { en } from './inicio';
import type { Barco } from './nave';
import type { Isla } from './tipos';

/** How near and how far it can go: at 1 the whole planet is seen. */
const CERCA_DEL_BARCO = -0.12,
  CERCA_DEL_SUELO = 0.02;
/**
 * The view goes slower and slower as it arrives, and it would take seconds to do the last bit, that nobody sees. So it
 * never goes slower than this, for each second: a pixel in each frame, or less. While it moves nothing can be kept.
 */
const MINIMO = 0.015,
  /** The same for a place, in units, from sailing to building, and for how much to one side of the canvas it is. */
  MINIMO_DE_LUGAR = 20,
  MINIMO_DE_OBRA = 0.1,
  MINIMO_DE_LADO = 0.01;
/** From one number to another one: the part `k` of what is left, or `minimo` when that is less. */
function llegar(de: number, a: number, k: number, minimo: number): number {
  const falta = Math.abs(a - de),
    paso = Math.max(falta * k, minimo);
  return paso >= falta ? a : de + Math.sign(a - de) * paso;
}
export type Mirada = ReturnType<typeof crearMirada>;

export function crearMirada({ cam, armar, tocar }: Camara, nave: Barco, quieto: () => boolean) {
  const m = {
    /** What it looks at, and which way. */
    foco: nave.p,
    f: hacia(nave.p, en(-90, 60)),
    /** From near, 0, to seeing the whole planet, 1. The hand moves one of the other two. */
    z: 0,
    zNavega: 0,
    zConstruye: 0.27,
    /** What it looks at when something is being built. */
    obra: en(20, 20),
    /** From 0, sailing, to 1, building. */
    construye: 0,
    /** How much it turned since the beginning: the sky turns with it. */
    rumbo: 0,
  };
  let lado = 0,
    gira = 0,
    /** The faster the ship goes, the higher the eye. It waits too when the hand holds the ground. */
    corre = 1,
    /** What the ship slowed down in the meantime: the eye takes it little by little when the hand lets go. */
    atraso = 0,
    /** The hand holds the ground: until it lets go, the view only does what the hand asks. */
    sujeta = false;

  function haciaLaObra(k: number, minimo: number): V3 {
    const falta = lejos(m.foco, m.obra);
    return falta <= minimo ? m.obra : medio(m.foco, m.obra, Math.max(k, minimo / falta));
  }
  function mirar(dt: number, construye: boolean, conLaMano = false): void {
    const suelta = sujeta && !conLaMano;
    sujeta = conLaMano;
    if (sujeta) return poner();
    const k = quieto() ? 1 : 1 - Math.exp(-dt * 3.6),
      foco = !construye
        ? medio(m.foco, nave.p, quieto() ? 1 : 1 - Math.exp(-dt * 7))
        : haciaLaObra(k, MINIMO_DE_LUGAR * dt);
    m.f = llevar(m.f, m.foco, foco);
    m.foco = foco;
    let a = gira;
    gira = 0;
    if (!construye && nave.v > 8) {
      const falta = aLaIzquierda(foco, m.f, llevar(nave.d, nave.p, foco));
      a += falta * (1 - Math.exp(-dt * 1.5 * Math.min(1, nave.v / 130)));
    }
    m.f = girar(m.f, foco, a);
    m.rumbo += a;
    m.z = llegar(m.z, construye ? m.zConstruye : m.zNavega, k, MINIMO * dt);
    m.construye = llegar(m.construye, construye ? 1 : 0, k, MINIMO_DE_OBRA * dt);
    const pide = 1 + Math.min(1, Math.max(0, nave.v) / 330) * 0.05 * (1 - m.construye);
    atraso = llegar(suelta ? corre - pide : atraso, 0, k, MINIMO * dt);
    corre = pide + atraso;
    // With the ship at rest there is room for what is ahead.
    const aUnLado = !construye && nave.quieta >= 1.2 && cam.W > cam.H ? 0.13 : 0;
    // It goes back with all the rest when something is going to be built.
    lado = llegar(
      lado,
      aUnLado,
      construye || quieto() ? k : 1 - Math.exp(-dt * 1.4),
      MINIMO_DE_LADO * dt,
    );
    poner();
  }
  /** The eye goes up and forward at the same time, until it is over the planet looking straight down. */
  function poner(): void {
    const { W, H } = cam,
      { z, construye, foco, f } = m,
      alta = W < H,
      sube = alta ? 1.16 : 1;
    cam.foco = Math.min(H * 1.3, W * 1.42);
    cam.alto = 500 * sube * 10.5 ** z * corre;
    const atras = Math.max(0, 420 * sube * (1 - z) * (1 + z)),
      // Where on the screen, from its top, what it looks at has to be.
      y = mezcla(mezcla(alta ? 0.68 : 0.735, 0.62, construye), 0.5, Math.max(0, z)),
      b = atras / R;
    cam.u = ir(foco, por(f, -1), atras);
    cam.f = llevar(f, foco, cam.u);
    cam.cx = W * (0.5 - lado * (1 - z));
    cam.cy = H * 0.5;
    cam.cab =
      Math.atan2(R + cam.alto - R * Math.cos(b), R * Math.sin(b)) -
      Math.atan(((y - 0.5) * H) / cam.foco);
    cam.vuelca = mezcla(0.62, 0.26, construye);
    armar();
  }
  /** Turns the ball until `a` is where `b` is seen now. */
  function rodar(a: V3 | null, b: V3 | null): void {
    if (!a || !b || lejos(a, b) > 700) return;
    const gira = giroDe(b, a);
    m.f = gira(m.f);
    m.foco = m.obra = gira(m.foco);
    poner();
  }
  return Object.assign(m, {
    mirar,
    poner,
    /** It is still getting somewhere. */
    seMueve: (construye: boolean): boolean =>
      Math.abs(m.z - (construye ? m.zConstruye : m.zNavega)) > 0.002 ||
      Math.abs(m.construye - (construye ? 1 : 0)) > 0.002 ||
      lejos(m.foco, construye ? m.obra : nave.p) > 0.5,
    acercar(d: number, construye: boolean): void {
      if (construye) m.zConstruye = limitar(m.zConstruye + d, CERCA_DEL_SUELO, 1);
      else m.zNavega = limitar(m.zNavega + d, CERCA_DEL_BARCO, 1);
    },
    /** The same while the hand holds the ground of that pixel, that does not go away from it. */
    acercarEn(d: number, x: number, y: number): void {
      const a = tocar(x, y, 10);
      m.z = m.zConstruye = limitar(m.z + d, CERCA_DEL_SUELO, 1);
      poner();
      rodar(a, tocar(x, y, 10));
    },
    /** Sailing, the view only turns: the ship stays where it is. */
    girar(px: number): void {
      gira += (px / cam.foco) * 1.1;
    },
    /** Grabs the ball and turns it: what was under the pointer stays under it. */
    arrastrar(x0: number, y0: number, x1: number, y1: number): void {
      rodar(tocar(x0, y0, 10), tocar(x1, y1, 10));
    },
    /** Over the ground, `dx` units to the right and `dy` ahead. */
    mover(dx: number, dy: number): void {
      const d = Math.hypot(dx, dy);
      if (!d) return;
      const de = sujeta ? m.foco : m.obra,
        f = llevar(m.f, m.foco, de),
        a = ir(de, mas(por(f, dy / d), cruz(f, de), dx / d), d);
      m.obra = a;
      if (!sujeta) return;
      m.f = llevar(m.f, m.foco, a);
      m.foco = a;
    },
    /** When a tool is taken it looks ahead, toward the land that is there. */
    haciaTierra(islas: readonly Isla[]): void {
      const delante: V3 = ir(nave.p, llevar(m.f, m.foco, nave.p), 380);
      let mejor: Isla | null = null,
        d = 620;
      for (const i of islas) {
        const e = lejos(i.c, delante);
        if (e < d) {
          d = e;
          mejor = i;
        }
      }
      m.obra = mejor ? unidad(mas(por(delante, 0.35), mejor.c, 0.65)) : delante;
    },
  });
}
