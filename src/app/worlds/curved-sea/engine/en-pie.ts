/* How what stands is painted: born, pushed by the wind, shaken, and seen through when it hides the ship. */
import { dibujarCasa, dibujarHumo, loQueTarda } from '../../../drawings/casas';
import { TAU, bola, escalon, salePasado } from '../../../drawings/pincel';
import type { Camara } from './camara';
import type { Cosa } from './cosas';
import { alPie, type Dibujos } from './dibujos';
import type { Hojas, Sitio } from './hojas';
import { VIEJO, type Tiempos } from './tiempos';
import type { CasaEnPie, Lienzo } from './tipos';

/** How long something takes to come out of the ground. */
const BROTA = 0.6;
/** Where the ship is on the screen: `k` is how near, and 0 when there is nothing to see through. */
export interface Nave {
  x: number;
  y: number;
  e: number;
  k: number;
}
export type EnPie = ReturnType<typeof crearEnPie>;
/** Wider and taller, from its foot. */
const estirar = ({ x, y, ang, ex, ey }: Sitio, ancho: number, alto: number): Sitio => ({
  x,
  y,
  ang,
  ex: ex * ancho,
  ey: ey * alto,
});

export function crearEnPie(
  { cam, P, parado }: Camara,
  hojas: Hojas,
  dibujos: Dibujos,
  tiempos: Tiempos,
  /** From 0, sailing, to 1, building. */
  construye: () => number,
) {
  const { poner, pararse } = hojas;
  const nave: Nave = { x: 0, y: 0, e: 1, k: 0 };

  /** What is between us and the ship lets it be seen. */
  function vela(s: Cosa, x: number, y: number, ancho: number): number {
    if (s.chica || !nave.k || P.c < nave.k || construye() > 0.5) return 1;
    const { e } = nave,
      aUnLado = escalon(ancho, ancho + 90 * e, Math.abs(x - nave.x)),
      delante = escalon(nave.y + 10 * e, nave.y + 60 * e, y);
    return 1 - 0.68 * (1 - aUnLado) * delante;
  }
  function casa(c: Lienzo, h: CasaEnPie, s: Cosa, q: Sitio, edad: number): void {
    // Its pieces are only counted while it may be missing some.
    const tarda = edad < VIEJO ? loQueTarda(h) : 0;
    if (h.pilotes) poner(c, dibujos.pilotes(h.ancho), q);
    if (edad < tarda) {
      pararse(c, q);
      dibujarCasa(c, h, edad);
      if (edad < tarda * 0.6) return;
      c.globalAlpha *= Math.min(1, (edad / tarda - 0.6) * 4);
      alPie(c, h.ancho, h.c % 4);
      return;
    }
    const f = tiempos.estirado(s.clave);
    poner(c, s.hoja()!, f === 1 ? q : estirar(q, 2 - f, f));
    if (q.ex < 0.25 * (cam.foco / 900)) return;
    pararse(c, q);
    const bocanada = hojas.copia(dibujos.bocanada(), q.ex);
    dibujarHumo(c, h, tiempos.t(), (x, y, r) => c.drawImage(bocanada, x - r, y - r, r * 2, r * 2));
  }
  /** The light of a lighthouse goes around: from the front, it opens and closes to each side. */
  function haz(c: Lienzo, f: number): void {
    const t = tiempos.t(),
      d = Math.cos(t * 0.7 + f);
    c.fillStyle = '#ffe9a8';
    c.globalAlpha = 0.16;
    c.beginPath();
    c.arc(0, -119, 26 + 5 * Math.sin(t * 2 + f), 0, TAU);
    c.fill();
    for (const [largo, alfa] of [
      [150, 0.12],
      [95, 0.16],
    ])
      for (const lado of [1, -1]) {
        const l = largo * d * lado,
          a = 0.16 * largo;
        c.globalAlpha = alfa * Math.abs(d);
        c.beginPath();
        c.moveTo(0, -119);
        c.lineTo(l, -119 - a);
        c.quadraticCurveTo(l * 1.13, -119, l, -119 + a);
        c.closePath();
        c.fill();
      }
  }
  function chorro(c: Lienzo): void {
    c.lineCap = 'round';
    c.strokeStyle = '#d8f5ee';
    c.lineWidth = 2.6;
    c.globalAlpha = 0.9;
    c.beginPath();
    for (const s of [-1, 1]) {
      c.moveTo(s * 15, -39);
      c.quadraticCurveTo(s * 25, -38, s * 26, -13);
      c.moveTo(s * 7, -37);
      c.quadraticCurveTo(s * 11, -33, s * 11, -8);
    }
    c.stroke();
    for (let i = 0; i < 6; i++) {
      const u = (tiempos.t() * 0.9 + i / 6) % 1,
        x = (i % 2 ? 1 : -1) * (3 + u * 13);
      bola(c, x, -44 - Math.sin(u * Math.PI) * 17 + u * 7, 2.4 * (1 - u * 0.4), '#e9fbf6');
    }
  }

  return {
    nave,
    /** Where it is on the screen now. */
    sitio(s: Cosa): Sitio {
      const ang = parado(s.p, s.alto),
        ex = P.k * s.e;
      return {
        x: P.x,
        y: P.y - tiempos.salto(s.clave) * P.k,
        ang,
        ex,
        // Seen from higher up, it is a little shorter.
        ey: ex * (0.93 - construye() * 0.07),
      };
    },
    /** With `alfa` it is not there yet: it is what a tool would make. */
    pintar(c: Lienzo, s: Cosa, alfa = 1): void {
      const q = this.sitio(s),
        edad = tiempos.edad(s.clave),
        hoja = s.hoja();
      if (!hoja) return;
      c.globalAlpha = alfa * vela(s, q.x, q.y, s.tapa * q.ex);
      if (s.casa) casa(c, s.casa, s, q, edad);
      else {
        const nace = edad > BROTA ? 1 : salePasado(Math.max(0.02, edad / BROTA)),
          t = tiempos.t(),
          f = s.f ?? 0,
          sopla = Math.sin(t * 1.5 + f + s.p[0] * 20) + 0.45 * Math.sin(t * 3.1 + f * 2);
        const crece = nace === 1 ? q : estirar(q, (2 - nace) * Math.min(1, nace), nace);
        poner(c, hoja, crece, (s.viento ?? 0) * sopla);
        if (s.mueve) {
          pararse(c, crece);
          if (s.mueve === 'faro') haz(c, f);
          else chorro(c);
        }
      }
      c.globalAlpha = 1;
    },
  };
}
