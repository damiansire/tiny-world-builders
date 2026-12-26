/* A whale that comes up near the village, breathes and goes down. She always finds water. */
import { escalon } from '../../../drawings/pincel';
import { ASOMA, type Camara } from './camara';
import type { Dibujos } from './dibujos';
import { girar, hacia, ir, lejos, llevar, mezcla, punto } from './esfera';
import type { Flotar } from './flotar';
import type { Caja, Hojas } from './hojas';
import { en } from './inicio';
import type { Motas } from './motas';
import type { Mundo } from './mundo';
import type { Turno } from './orden';
import type { Barco } from './nave';
import { altoEn } from './suelo';
import type { Tiempos } from './tiempos';
import type { Lienzo } from './tipos';

/** She comes up again after so many seconds, and by then she is under the water. */
const CICLO = 19,
  ABAJO = 13.9;
/** Deeper than this there is room for her. */
const HONDO = 0.03;
/** With her tail, the water that she blows and her reflection. */
const CAJA_DE_TODA: Caja = [-190, -170, 190, 110];
export type Ballena = ReturnType<typeof crearBallena>;

export function crearBallena(
  { cam, P, parado, achate, enPantalla }: Camara,
  { reflejar, hundir, pararse }: Hojas,
  dibujos: Dibujos,
  mundo: Mundo,
  barco: Barco,
  flotar: Flotar,
  motas: Motas,
  tiempos: Tiempos,
  quieto: () => boolean,
) {
  let p = en(640, -520),
    d = hacia(p, en(-900, -760)),
    hora = 5;
  const tierraEn = (q: typeof p) => altoEn(q, mundo.islas()) > HONDO;
  /** Up to the surface, and the tail when she goes down: how much of each is out, from 0 to 1. */
  function afuera(): { ciclo: number; cuerpo: number; cola: number } {
    const ciclo = quieto() ? 6 : hora % CICLO;
    return {
      ciclo,
      cuerpo: escalon(0, 1.6, ciclo) * (1 - escalon(9.5, 11.5, ciclo)),
      cola: escalon(10.4, 11.4, ciclo) * (1 - escalon(12.6, 13.8, ciclo)),
    };
  }
  function soplo(c: Lienzo, ciclo: number): void {
    const s = escalon(2, 2.5, ciclo) * (1 - escalon(3.8, 4.6, ciclo));
    c.lineCap = 'round';
    for (const [color, ancho] of [
      ['#7fc0cc', 9],
      ['#e9fbf6', 5],
    ] as const) {
      c.strokeStyle = color;
      c.lineWidth = ancho;
      c.beginPath();
      for (const x of [-1, 1]) {
        c.moveTo(0, 0);
        c.quadraticCurveTo(x * 2, -46 * s, x * 26, -44 * s + 8);
      }
      c.moveTo(0, 0);
      c.lineTo(0, -52 * s);
      c.stroke();
    }
  }
  function pintar(c: Lienzo): void {
    const { ciclo, cuerpo, cola } = afuera(),
      t = tiempos.t(),
      ang = parado(p, 0),
      a = achate(p),
      mira = punto(d, cam.r) >= 0 ? 1 : -1,
      { x, y } = P,
      e = P.k * 1.15;
    if (!enPantalla(CAJA_DE_TODA)) return;
    if (cuerpo > 0) {
      const hoja = dibujos.animal('ballena'),
        baja = mezcla(92, 16 + Math.sin(t * 1.2) * 5, cuerpo),
        q = { x, y, ang, ex: e * mira, ey: e };
      reflejar(c, hoja, { ...q, y: y + 6 * e, ey: e * 0.6 }, t, 0.3 * cuerpo, 0.9);
      hundir(c, hoja, q, baja, 12);
      flotar.faldon(c, [x, y + 3 * e], 132 * e * cuerpo, a * 0.4, ang);
      if (ciclo > 2 && ciclo < 4.6) {
        pararse(c, { x: x + 40 * mira * e, y: y - 58 * e * cuerpo, ang, ex: e, ey: e });
        soplo(c, ciclo);
        if (Math.random() < 0.6)
          motas.volar(p, 118, {
            x: 40 * mira + (Math.random() - 0.5) * 30,
            vx: (Math.random() - 0.5) * 90,
            vy: 40,
            r: 2.6,
            color: '#e9fbf6',
            dura: 0.9,
            cae: 280,
          });
      }
    }
    if (cola > 0) {
      const atras = x - 60 * mira * e,
        colea = ang + Math.sin(ciclo * 5) * 0.1;
      hundir(
        c,
        dibujos.animal('cola'),
        { x: atras, y, ang: colea, ex: e, ey: e },
        mezcla(70, 0, cola),
        8,
      );
      flotar.faldon(c, [atras, y + 2 * e], 34 * e, a * 0.6, ang);
    }
  }
  return {
    nadar(dt: number): void {
      if (quieto()) return;
      hora += dt;
      const q = ir(p, d, 44 * dt);
      d = llevar(d, p, q);
      p = q;
      if (tierraEn(ir(p, d, 260))) d = girar(d, p, 0.5 * dt);
      if (!tierraEn(p) && lejos(p, barco.p) >= 150) return;
      // Land came up where she was, or the ship: she goes under and comes up farther away.
      hora += Math.max(0, ABAJO - (hora % CICLO));
      const lejano = ir(p, d, 500 * dt);
      d = llevar(d, p, lejano);
      p = lejano;
    },
    turnos(): Turno[] {
      const k = punto(p, cam.u),
        { cuerpo, cola } = afuera();
      if (k < Math.cos(cam.caida + ASOMA) || cam.alto > 2400 || (!cuerpo && !cola) || tierraEn(p))
        return [];
      return [{ clave: k, pintar }];
    },
  };
}
