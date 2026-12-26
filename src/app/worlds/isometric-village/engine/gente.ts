/* Who lives there: Angie walks the paths, and each house has its ship close by. */
import { azar, limitar } from '../../../drawings/azar';
import {
  cascoDe,
  dibujarAngie,
  dibujarCasco,
  dibujarVarado,
  llegadaDelVarado,
} from '../../../drawings/gente';
import { TAU } from '../../../drawings/pincel';
import type { Dibujo, Ser } from './cosa';
import { desandar, sePasa, type Vengo } from './derivar';
import { ESCALON, P, U } from './iso';
import { CELDAS, EN_OBRA, celda, piso, vecinas, xDe, yDe } from './mapa';
import type { Mundo } from './mundo';
import { ordenDePie } from './orden';
import type { Sellos } from './sellos';
import type { Lienzo } from './tipos';
import { APOYO, LARGO_DE_ESCALERA, alturaDelPuente } from './dibujo/pasos';
import { ovalo } from './dibujo/trazos';

/** In units for each second, and in degrees. */
const PASO = 46,
  GIRO = 320,
  DE_LADO = 38;
/** Where to look for a bridge from a foot: under it, and as far as one goes over the shore. */
const SOBRE_LA_ORILLA = [[0, 0], [APOYO, 0], [-APOYO, 0], [0, APOYO], [0, -APOYO]] as const; // prettier-ignore
/** A new ship waits for its house, and then it comes down. */
const ESPERA = 1.5,
  BAJA = 1.7;
const CASCO = { caja: [28, 32, 22] as const };
const cascos = [0, 1, 2, 3, 4].map((k): Dibujo => ({
  id: `casco${k}`,
  ...CASCO,
  dibujar: (c) => dibujarCasco(c, k),
}));
const sombra = (c: Lienzo, r: number): void => ovalo(c, 4, 1, r, r * 0.46, 'rgba(54,58,120,.3)');
const alCentro = (c: number): readonly [number, number] => [(xDe(c) + 0.5) * U, (yDe(c) + 0.5) * U];
const bajoElPie = (x: number, y: number): number => celda(Math.floor(x / U), Math.floor(y / U));

export type Gente = ReturnType<typeof crearGente>;
export function crearGente(mundo: Mundo, sellos: Sellos, quieto: () => boolean) {
  /** How high the ground is under a foot, with its stairs and its bridges. */
  function alturaEn(x: number, y: number): number {
    const c = bajoElPie(x, y),
      cx = xDe(c),
      cy = yDe(c);
    let z = piso(mundo.terreno(), c) * ESCALON;
    // Its boards also go over both shores.
    for (const [a, b] of z ? [] : SOBRE_LA_ORILLA) {
      const q = bajoElPie(x + a, y + b),
        puente = mundo.puentes().get(q);
      if (!puente || (puente.eje === 'x' ? b : a)) continue;
      const u = puente.eje === 'x' ? x - xDe(q) * U : y - yDe(q) * U;
      return alturaDelPuente(puente.n, puente.j * U + u);
    }
    for (const e of mundo.escaleras()) {
      if (e.x !== cx || e.y !== cy) continue;
      const u = (x - (cx + 0.5) * U) * e.a + (y - (cy + 0.5) * U) * e.b;
      if (u > -2) z += e.sube * ESCALON * Math.min(1, (u + 2) / LARGO_DE_ESCALERA);
    }
    return z;
  }

  // --- Angie ------------------------------------------------------------------------------------------
  const angie = { x: 1.5 * U, y: 1.5 * U, ruta: [] as number[], espera: 0.4, yaw: 30, paso: 0, salto: 0 }; // prettier-ignore
  /** Everywhere on the paths, but not through the fountain. */
  const pasa = (c: number): boolean =>
    mundo.calles().has(c) && !mundo.plazas().some((p) => celda(p.x, p.y) === c);
  /** Somewhere where she can walk to. */
  function planear(): void {
    const aqui = bajoElPie(angie.x, angie.y),
      vengo: Vengo = new Map([[aqui, null]]),
      t = mundo.terreno();
    for (const c of vengo.keys())
      for (const q of vecinas(c)) if (!vengo.has(q) && pasa(q) && sePasa(t, c, q)) vengo.set(q, c);
    const llega = [...vengo.keys()].slice(1);
    if (!llega.length) {
      rescatar(aqui);
      return;
    }
    const fin = llega[Math.floor(Math.random() * llega.length)];
    angie.ruta = [fin, ...desandar(vengo, fin)].reverse().slice(1);
  }
  /** The path was taken away from under her: she goes to the nearest one. */
  function rescatar(aqui: number): void {
    if (pasa(aqui)) return;
    const lejos = (c: number): number => Math.hypot(xDe(c) - xDe(aqui), yDe(c) - yDe(aqui)),
      cerca = [...mundo.calles()].filter(pasa).sort((a, b) => lejos(a) - lejos(b))[0];
    if (cerca !== undefined) angie.ruta = [cerca];
  }
  function andar(dt: number): void {
    angie.salto = Math.max(0, angie.salto - dt * 1.8);
    if (angie.espera > 0) {
      angie.espera -= dt;
      if (angie.espera <= 0) planear();
      return;
    }
    const va = angie.ruta[0];
    if (va === undefined || !pasa(va)) {
      angie.ruta = [];
      angie.espera = va === undefined ? 1 + Math.random() * 3.5 : 0.3;
      return;
    }
    const [tx, ty] = alCentro(va),
      dx = tx - angie.x,
      dy = ty - angie.y,
      d = Math.hypot(dx, dy),
      q = Math.min(1, (PASO * dt) / (d || 1));
    angie.x += dx * q;
    angie.y += dy * q;
    if (q === 1) angie.ruta.shift();
    const quiere = (Math.sign(dx - dy) || 1) * DE_LADO;
    angie.yaw += limitar(quiere - angie.yaw, -GIRO * dt, GIRO * dt);
    angie.paso += dt * 9;
  }
  const serDeAngie = (): Ser => ({
    en: P(angie.x, angie.y, alturaEn(angie.x, angie.y)),
    orden: ordenDePie(mundo.terreno(), angie.x / U, angie.y / U),
    dibujar(c) {
      sombra(c, 17);
      c.translate(0, -Math.sin(angie.salto * Math.PI) * 26);
      c.scale(0.86, 0.86);
      const camina = angie.ruta.length > 0 && angie.espera <= 0;
      dibujarAngie(c, { yaw: angie.yaw, paso: camina ? angie.paso : 0 });
    },
  });

  // --- The ships --------------------------------------------------------------------------------------
  interface Nave {
    x: number;
    y: number;
    z: number;
    /** Where it goes, and until when it stays there. */
    tx: number;
    ty: number;
    hasta: number;
    mira: number;
    readonly nace: number;
  }
  const naves = new Map<number, Nave>();
  let habia = false;
  /** The ones of new houses come from the sky. */
  function pasear(t: number, dt: number): void {
    const vecinos = mundo.vecinos();
    for (const { casa, x, y } of vecinos) {
      let n = naves.get(casa.id);
      if (!n) {
        n = {
          x: x * U,
          y: y * U,
          z: alturaEn(x * U, y * U),
          tx: x * U,
          ty: y * U,
          hasta: t + 2 + azar(casa.id) * 4,
          mira: 0,
          nace: habia && !quieto() ? t + ESPERA : -BAJA,
        };
        naves.set(casa.id, n);
      }
      if (t > n.hasta) {
        n.hasta = t + 3 + Math.random() * 5;
        const otro = lugarCerca((casa.x + 1) * U, (casa.y + 1) * U);
        if (otro) [n.tx, n.ty] = otro;
      }
      const dx = n.tx - n.x,
        dy = n.ty - n.y,
        q = Math.min(1, dt * 0.9);
      n.x += dx * q;
      n.y += dy * q;
      n.z += (alturaEn(n.x, n.y) - n.z) * Math.min(1, dt * 7);
      n.mira = limitar((dx - dy) / 40, -1, 1);
    }
    const quedan = new Set(vecinos.map((v) => v.casa.id));
    for (const id of naves.keys()) if (!quedan.has(id)) naves.delete(id);
    habia = true;
  }
  /** In front of a house and not inside of another one. Null when that did not come out. */
  function lugarCerca(x: number, y: number): readonly [number, number] | null {
    const a = Math.random() * TAU,
      r = (1.7 + Math.random() * 1.4) * U,
      [nx, ny] = [x + Math.cos(a) * r, y + Math.sin(a) * r],
      c = bajoElPie(nx, ny),
      libre = CELDAS.has(c) && !mundo.ocupadas().has(c) && !EN_OBRA.has(c);
    return libre && Math.cos(a) + Math.sin(a) > 0 ? [nx, ny] : null;
  }
  function serDeNave(id: number, n: Nave, ahora: number, viento: number): Ser | null {
    if (ahora < n.nace) return null;
    const { lejos, fuego } = llegadaDelVarado(limitar((ahora - n.nace) / BAJA, 0, 1)),
      cual = id * 3 + 1;
    return {
      en: P(n.x, n.y, n.z),
      // While it comes down it is in front of everything.
      orden: ordenDePie(mundo.terreno(), n.x / U, n.y / U) + (lejos > 0.02 ? 60 : 0),
      dibujar(c) {
        sombra(c, 13 * (1 - 0.7 * lejos));
        c.translate(lejos * 380, -lejos * 460 - 5);
        c.scale(0.86, 0.86);
        dibujarVarado(c, cual, viento, { mira: n.mira, fuego }, (g) => {
          const { img, px, py, e } = sellos.sello(cascos[cascoDe(cual)]);
          g.drawImage(img, -px / e, -py / e, img.width / e, img.height / e);
        });
      },
    };
  }

  return {
    angie,
    alturaEn,
    mover(t: number, dt: number): void {
      const paso = quieto() ? 0 : dt;
      andar(paso);
      pasear(t, paso);
    },
    /** `ahora` is the clock of what happens, and `viento` the one that stops for who asks for less movement. */
    todos: (ahora: number, viento: number): Ser[] =>
      [serDeAngie(), ...[...naves].map(([id, n]) => serDeNave(id, n, ahora, viento))].filter(
        (s) => s !== null,
      ),
    /** Whether somebody arrives now. */
    llegando: (t: number): boolean => [...naves.values()].some((n) => t < n.nace + BAJA),
  };
}
