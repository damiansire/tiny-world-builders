/* Angie walks along the paths. Her model gives a picture for each angle, and the last ones are kept. */
import { proyectar } from '../../../drawings/angie-3d';
import { azar, limitar } from '../../../drawings/azar';
import { TAU, type Lienzo } from '../../../drawings/pincel';
import type { Andar } from './andar';
import { SUR } from './cosas';
import { PLAZA, enCelda } from './lugares';
import { R, celda, celdaDe, vecinas } from './malla';
import type { Mundo } from './mundo';
import { alturaDe } from './relieve';
import {
  angulo,
  cruz,
  dot,
  haciaDesde,
  largo,
  resta,
  suma,
  por,
  tangente,
  type V3,
} from './vector';
import { partes } from './piezas';
import type { Volumen } from './volumen';

/** The size of a picture, how many are kept, and how many degrees there are from one to the next. */
const LADO = 200,
  CUANTOS = 72,
  PASO_YAW = 12,
  PASO_PITCH = 10;
/** Further than this from the square, she would rather turn back. */
const CERCA = 620;

/** They are asked for one at a time: each one is a drawing that has to be read. */
function crearRetratos() {
  const listos = new Map<string, HTMLCanvasElement>();
  let pide: HTMLImageElement | null = null,
    ultimo: HTMLCanvasElement | null = null;
  function pedir(clave: string, yaw: number, pitch: number): void {
    const img = (pide = new Image());
    img.onload = () => {
      if (pide !== img) return;
      pide = null;
      const viejo = listos.size >= CUANTOS ? listos.keys().next().value : undefined,
        l = document.createElement('canvas');
      if (viejo !== undefined) listos.delete(viejo);
      l.width = l.height = LADO;
      l.getContext('2d')!.drawImage(img, 0, 0, LADO, LADO);
      listos.set(clave, l);
    };
    img.src = `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-90 -90 180 180" width="${LADO}" height="${LADO}">${proyectar({ yaw, pitch }, 'a')}</svg>`,
    )}`;
  }
  return {
    /** The one of that angle, or the last one that there was. */
    de(yaw: number, pitch: number): HTMLCanvasElement | null {
      const clave = `${yaw},${pitch}`,
        ya = listos.get(clave);
      if (!ya) {
        if (!pide) pedir(clave, yaw, pitch);
        return ultimo;
      }
      // The ones that are used go to the end: the first one is the one that nobody has seen for longest.
      listos.delete(clave);
      listos.set(clave, ya);
      return (ultimo = ya);
    },
    pidiendo: () => pide !== null,
    vaciar(): void {
      pide = ultimo = null;
      listos.clear();
    },
  };
}

export type Angie = ReturnType<typeof crearAngie>;
export function crearAngie(mundo: Mundo, andar: Andar, quieto: () => boolean) {
  const retratos = crearRetratos(),
    va = { a: enCelda(100, 60), b: enCelda(95, 25), u: 0 },
    en = { n: PLAZA, h: 0, f: SUR(PLAZA) };
  let paso = 0,
    espera = 0,
    salto = -Infinity,
    t = 0,
    puesta = false;

  /** Her path is gone: she goes to the nearest one, if there is any. */
  function buscarCamino(): boolean {
    const camino = mundo.camino();
    if (camino.has(va.a) && camino.has(va.b)) return true;
    let mejor = -1,
      d = -2;
    for (const c of camino)
      if (dot(celda[c], en.n) > d && vecinas[c].some((v) => camino.has(v))) {
        d = dot(celda[c], en.n);
        mejor = c;
      }
    if (mejor < 0) return false;
    Object.assign(va, { a: mejor, b: vecinas[mejor].find((v) => camino.has(v)), u: 0 });
    puesta = false;
    return true;
  }
  /** She likes to keep going the way she was going, near the village. */
  function elegir(): void {
    const { a: antes, b: c } = va,
      camino = mundo.camino(),
      recta = tangente(celda[c], resta(celda[c], celda[antes])),
      gana = (v: number): number =>
        dot(haciaDesde(celda[c], celda[v]), recta) +
        azar(t + v) * 1.3 -
        (angulo(celda[v], PLAZA) * R > CERCA ? 3 : 0);
    const [sigue = antes] = vecinas[c]
      .filter((v) => camino.has(v) && v !== antes)
      .sort((p, q) => gana(q) - gana(p));
    Object.assign(va, { a: c, b: sigue, u: 0 });
    if (azar(t * 3.3) < 0.05) espera = 1.5 + azar(t) * 2;
  }

  return {
    en,
    mover(dt: number): void {
      t += dt;
      if (!buscarCamino()) {
        // Nowhere to walk: she waits where she was, whatever happens to the ground.
        en.h = alturaDe(mundo.tierra(), celdaDe(en.n));
        return;
      }
      if (espera > 0) espera -= dt;
      else if (!quieto()) {
        va.u += (dt * 46) / Math.max(20, angulo(celda[va.a], celda[va.b]) * R);
        paso += dt * 8;
        if (va.u >= 1) elegir();
      }
      const p = andar(va.a, va.b, va.u),
        q = andar(va.a, va.b, Math.min(1, va.u + 0.1)),
        d = resta(q.n, p.n);
      if (largo(d) > 1e-6) {
        const quiere = tangente(p.n, d),
          mira = tangente(p.n, en.f),
          lado = cruz(p.n, mira);
        // What is behind her pulls to no side: she goes round by the nearest one.
        const hacia = dot(mira, quiere) < 0 ? por(lado, dot(lado, quiere) < 0 ? -1 : 1) : quiere;
        en.f = puesta ? tangente(p.n, suma(mira, por(hacia, 0.16))) : quiere;
      }
      puesta = true;
      en.n = p.n;
      en.h = p.h;
    },
    saltar(): void {
      if (quieto()) return;
      salto = t;
      espera = 1.2;
    },
    saltando: () => t - salto < 0.9,
    /** A picture of her is on its way: somebody has to draw her again. */
    falta: () => retratos.pidiendo(),
    dibujar(ctx: Lienzo, v: Volumen): void {
      const s = t - salto,
        alto = s < 0.9 ? Math.abs(Math.sin(s * 7)) * 26 * (1 - s) : 0,
        anda = espera > 0 || quieto() ? 0 : 1;
      v.pararse(ctx, en.n, tangente(en.n, en.f), en.h + alto, 1.08);
      dibujarAngie(v, retratos, paso, anda);
    },
    destruir: retratos.vaciar,
  };
}

const PIEL = '#f7d9ea';
function dibujarAngie(
  v: Volumen,
  retratos: ReturnType<typeof crearRetratos>,
  paso: number,
  anda: 0 | 1,
): void {
  const { f, X, Y } = v,
    { ctx } = f,
    bote = Math.abs(Math.sin(paso)) * 2.4 * anda,
    yaw = (Math.atan2(-f.az, f.fz) * 180) / Math.PI,
    pitch = (Math.asin(limitar(f.uz, -1, 1)) * 180) / Math.PI,
    redondo = Math.round(yaw / PASO_YAW) * PASO_YAW,
    img = retratos.de(
      redondo === -180 ? 180 : redondo,
      Math.round(pitch / PASO_PITCH) * PASO_PITCH,
    );
  const linea = (a: V3, b: V3, ancho: number, color: string): void => {
    ctx.beginPath();
    ctx.moveTo(X(...a), Y(...a));
    ctx.lineTo(X(...b), Y(...b));
    v.tinta(ancho * f.s, color);
  };
  function cuerpo(): void {
    if (!img) return;
    const w = 63.5 * f.s;
    ctx.save();
    ctx.translate(X(0, 33 + bote, 0), Y(0, 33 + bote, 0));
    ctx.rotate(f.ang - (((yaw - redondo) * Math.PI) / 180) * f.uz);
    ctx.drawImage(img, -w / 2, -w / 2, w, w);
    ctx.restore();
  }
  const trozos: (readonly [number, number, number, () => void])[] = [[0, 0, 0, cuerpo]];
  for (const lado of [-1, 1]) {
    const fase = paso + (lado > 0 ? Math.PI : 0),
      g = Math.sin(fase) * 7 * anda,
      y = 2 + Math.max(0, Math.cos(fase)) * 4 * anda,
      mano: V3 = [lado * 30, 24 + bote, -g * 0.7];
    trozos.push(
      [
        lado * 5,
        -26,
        g,
        () => {
          linea([lado * 4, 14 + bote, 0], [lado * 5.5, y + 1, g], 4.6, PIEL);
          linea([lado * 5.5, y, g - 1], [lado * 5.5, y, g + 3.5], 6.4, '#d4026a');
        },
      ],
      [
        lado * 30,
        -6,
        -g,
        () => {
          linea([lado * 23, 31 + bote, 0], mano, 3.9, PIEL);
          ctx.beginPath();
          ctx.arc(X(...mano), Y(...mano), 3.7 * f.s, 0, TAU);
          v.rellenar('#e90464');
        },
      ],
    );
  }
  partes(v, trozos);
}
