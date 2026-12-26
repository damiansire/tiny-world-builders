/* Who lives there: a small ship at the door of each house, and Remache next to the pier. */
import { azar, limitar } from '../../../drawings/azar';
import { loQueOcupa } from '../../../drawings/casas';
import { cascoDe, dibujarCasco, dibujarVarado, llegadaDelVarado } from '../../../drawings/gente';
import type { Camara } from './camara';
import { claveDeCasa } from './cosas';
import { R, cruz, ir, lejos, llevar, medio, type V3 } from './esfera';
import type { Flotar } from './flotar';
import type { Caja, Hojas } from './hojas';
import { en } from './inicio';
import type { Mirada } from './mirada';
import type { Mundo } from './mundo';
import type { Barco } from './nave';
import type { Turno } from './orden';
import { ALTURA, altoEn, nivelEn } from './suelo';
import type { Tiempos } from './tiempos';
import type { Casa, Lienzo } from './tipos';

/** A new neighbor waits for the house to be done, and then it takes this long to come down. */
const ESPERA = 1.6,
  BAJA = 2;
/** Smaller than this, in pixels per unit, nobody sees them blink. */
const DE_LEJOS = 0.6;
const CASCO = [-26, -31, 26, 21] as const;
/** One that floats, one that is still coming down from the sky, and Remache with its reflection. */
const CAJA_DE_VARADO: Caja = [-40, -70, 40, 40],
  CAJA_DE_LLEGADA: Caja = [-460, -690, 460, 40],
  CAJA_DE_REMACHE: Caja = [-100, -70, 100, 70];
export type Gente = ReturnType<typeof crearGente>;

export function crearGente(
  { cam, P, ver, parado, enPantalla, asoma }: Camara,
  hojas: Hojas,
  mundo: Mundo,
  mirada: Mirada,
  barco: Barco,
  flotar: Flotar,
  tiempos: Tiempos,
) {
  const { hoja, pararse, reflejar, hundir } = hojas;

  // --- The neighbors ----------------------------------------------------------------------------------
  function casco(c: Lienzo, cual: number): void {
    const h = hoja(`casco${cual}`, CASCO, (l) => dibujarCasco(l, cual)),
      [x0, y0, x1, y1] = CASCO;
    c.drawImage(hojas.copia(h, P.k), x0, y0, x1 - x0, y1 - y0);
  }
  /** The same one in a single picture, with its eyes. */
  const deLejos = (cual: number, mira: number) =>
    hoja(`varado${cascoDe(cual)},${mira}`, [-26, -58, 26, 0], (l) => {
      // Not while it blinks, and without how much it was floating.
      const t = 5 - azar(cual + 7) * 4;
      l.translate(0, -Math.sin(t * 2 + cual) * 2.2);
      dibujarVarado(l, cual, t, { mira, fuego: 0 });
    });
  function vecino(id: number, casa: Casa): Turno[] {
    const { p, ancho, c: cual } = casa;
    ver(p, 0);
    if (!asoma()) return [];
    const llega = limitar((tiempos.edad(claveDeCasa(id)) - ESPERA) / BAJA, 0, 1);
    if (!llega) return [];
    // It comes and goes in front of its house, at the side that we see.
    const t = tiempos.t(),
      a = t * 0.16 + cual * 1.7,
      f = llevar(mirada.f, mirada.foco, p),
      alLado = ir(p, cruz(f, p), Math.sin(a) * (ancho * 0.5 + 34)),
      q = ir(alLado, f, -34 - 12 * Math.cos(a * 2)),
      nivel = nivelEn(q, mundo.islas()),
      alto = nivel ? ALTURA[nivel] : 4;
    ver(q, alto);
    if (!enPantalla(llega < 1 ? CAJA_DE_LLEGADA : CAJA_DE_VARADO)) return [];
    const pintar = (c: Lienzo): void => {
      const { lejos: falta, fuego } = llegadaDelVarado(llega);
      flotar.mancha(c, q, alto, 17);
      const ang = parado(q, alto),
        e = P.k * 0.95,
        mirando = Math.cos(a) > 0 ? 1 : -1;
      if (!falta && !fuego && e < DE_LEJOS * cam.dpr) {
        const flota = Math.sin(t * 2 + cual) * 2.2 * e;
        hojas.poner(c, deLejos(cual, mirando), { x: P.x, y: P.y + flota, ang, ex: e, ey: e });
        return;
      }
      pararse(c, {
        x: P.x + falta * 420 * P.k,
        y: P.y - falta * 620 * P.k,
        ang: ang + falta * 0.5,
        ex: e,
        ey: e,
      });
      dibujarVarado(c, cual, t, { mira: mirando, fuego }, casco);
    };
    // A hill hides of them what it hides of their house: next to a wall that is whole, half of somebody is odd.
    const { alto: sube, media } = loQueOcupa(casa);
    return [{ clave: P.c + 1 / R, pie: { p, alto, ancho: media, sube }, pintar }];
  }

  // --- Remache, that floats beside the pier and makes room if something is built there ----------------
  const amarre = en(196, -372);
  let remache = amarre,
    vaA = amarre,
    mirara = 0;
  const libre = (p: V3): boolean =>
    altoEn(p, mundo.islas()) < 0.06 && !mundo.pisadas().hay(p, 76) && lejos(p, barco.p) > 120;
  function buscarAmarre(): V3 {
    for (let k = 0; k < 90; k++) {
      const a = k * 2.4,
        p = en(196 + Math.cos(a) * k * 7, -372 - Math.abs(Math.sin(a)) * k * 7);
      if (libre(p)) return p;
    }
    return vaA;
  }
  function pintarRemache(c: Lienzo): void {
    const h = hojas.obra('remache');
    if (!h) return;
    const ang = parado(remache, 0),
      { x, y } = P,
      e = P.k * 0.62,
      t = tiempos.t(),
      q = { x, y, ang, ex: e, ey: e };
    reflejar(c, h, { ...q, y: y + 6 * e, ey: e * 0.7 }, t, 0.3, 0.8);
    const mece = { ...q, ang: ang + Math.sin(t * 0.8) * 0.02 };
    hundir(c, h, mece, 30 + Math.sin(t * 1.1) * 2.4, 34);
    flotar.faldon(c, [x, y], e * 118, 0.2, ang);
  }

  return {
    avanzar(dt: number): void {
      mirara -= dt;
      if (mirara <= 0) {
        mirara = 0.5;
        vaA = buscarAmarre();
      }
      remache = medio(remache, vaA, Math.min(1, dt * 1.2));
    },
    turnos(): Turno[] {
      const q = mundo.vecinos().flatMap(({ id, casa }) => vecino(id, casa));
      ver(remache, 0);
      if (asoma() && enPantalla(CAJA_DE_REMACHE))
        q.push({
          clave: P.c,
          pie: { p: remache, alto: 0, ancho: 50, sube: 60 },
          pintar: pintarRemache,
        });
      return q;
    },
  };
}
