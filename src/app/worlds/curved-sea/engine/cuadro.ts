/*
 * What is painted on each frame, and in which order. The sea is in the middle of it: before it goes the land past
 * the horizon, whole, and the water covers its foot; after it, everything on this side, from far to near.
 */
import type { Aire } from './aire';
import type { Agua } from './agua';
import type { Angie } from './angie';
import type { Ballena } from './ballena';
import { ASOMA, ASOMA_LO_QUE_CARGA, type Camara } from './camara';
import type { Cielo } from './cielo';
import type { Cosa } from './cosas';
import type { EnPie } from './en-pie';
import { R, alRas, ir, por, punto } from './esfera';
import type { Gente } from './gente';
import type { Caja, Hojas } from './hojas';
import type { Pintor, Vista } from './isla';
import type { Mirada } from './mirada';
import type { Motas } from './motas';
import type { Mundo } from './mundo';
import type { Barco } from './nave';
import type { Navio } from './navio';
import { crearOrden, type Terraza, type Turno } from './orden';
import type { Puentes } from './puentes';
import type { Quietas } from './quietas';
import { ALTURA, ES_CLARO, altoEn } from './suelo';
import type { Tiempos } from './tiempos';
import type { Lazo, Lienzo, SobreAgua } from './tipos';
import type { Trazos } from './trazos';

/** From this high the grass, the reflections and the shadows of the clouds are not worth their time. */
const SIN_PASTO = 1700,
  SIN_REFLEJOS = 2200,
  SIN_SOMBRAS = 1600;
/** Around the middle of some stairs, up to the highest ones. */
const CAJA_DE_ESCALERA: Caja = [-60, -160, 60, 60];
/** The place of an island in the queue: right before everything that stands on it. */
const DEBAJO = 1e-4;
export interface Partes {
  readonly camara: Camara;
  readonly trazos: Trazos;
  readonly mundo: Mundo;
  readonly tiempos: Tiempos;
  readonly hojas: Hojas;
  readonly quietas: Quietas;
  readonly cielo: Cielo;
  readonly agua: Agua;
  readonly isla: Pintor;
  readonly puentes: Puentes;
  readonly enPie: EnPie;
  readonly barco: Barco;
  readonly navio: Navio;
  readonly mirada: Mirada;
  readonly angie: Angie;
  readonly gente: Gente;
  readonly ballena: Ballena;
  readonly aire: Aire;
  readonly motas: Motas;
  readonly cosas: () => readonly Cosa[];
}

export function crearCuadro({ camara, mundo, tiempos, hojas, quietas, ...x }: Partes) {
  const { cam, P, ver, parado, seVe, enPantalla, asoma } = camara,
    { isla, puentes, enPie, navio } = x,
    ordenar = crearOrden(camara, hojas);
  /** The angle from the place under the eye to the middle of something, and to where it ends. */
  const angulo = (k: number) => Math.acos(Math.min(1, k)),
    fin = (l: Lazo) => angulo(punto(l.c, cam.u)) + l.radio / R;

  /** What is painted on the pixels of the canvas, and not standing on a place. */
  const recto = (c: Lienzo): void => c.setTransform(1, 0, 0, 1, 0, 0);
  /** The beach and the grass. With `corta` false it is past the horizon: it has no foam, and nothing on it. */
  function suelo(c: Lienzo, v: Vista, corta: boolean): void {
    recto(c);
    if (corta) isla.espuma(c, v);
    if (!quietas.sirven()) return isla.suelo(c, v, corta);
    const pisos = corta ? [-2, -1].map((n) => ({ isla: v.isla, n, k: 0 })) : [],
      encima = pisos.map(isla.firma);
    quietas.pintar(
      c,
      `suelo ${v.isla.id} ${corta}`,
      encima.includes(null) ? null : [v, ...encima],
      {
        lazos: [v.arena, v.pasto, v.luz, v.sombra, ...pisos.map(isla.plazas)].flat(),
        alturas: [0, ALTURA[2]],
        corta,
        manchas: () => pisos.flatMap(isla.manchas),
      },
      (q) => isla.suelo(q, v, corta),
    );
  }
  function terraza(c: Lienzo, v: Vista, n: number, k: number, corta: boolean): void {
    recto(c);
    if (!quietas.sirven()) return isla.terraza(c, v, n, k, corta);
    const piso = { isla: v.isla, n, k },
      encima = corta ? isla.firma(piso) : 0;
    quietas.pintar(
      c,
      `terraza ${v.isla.id} ${n} ${k} ${corta}`,
      encima === null ? null : [v, encima],
      {
        lazos: [...v.lomas[n][k], ...isla.plazas(piso)],
        alturas: [ALTURA[n + 2], ALTURA[n + 3]],
        corta,
        manchas: () => (corta ? isla.manchas(piso) : []),
      },
      (q) => isla.terraza(q, v, n, k, corta),
    );
  }
  function mar(c: Lienzo): void {
    recto(c);
    if (quietas.sirven()) quietas.pintar(c, 'mar', [], null, x.agua.fondo);
    else x.agua.fondo(c);
  }
  /** Under the water. */
  function fondo(c: Lienzo, v: Vista): void {
    recto(c);
    isla.rizos(c, v);
    if (!quietas.sirven()) return isla.fondo(c, v);
    quietas.pintar(
      c,
      `fondo ${v.isla.id}`,
      [v],
      { lazos: [...v.bajo, ...v.claro], alturas: [0, 0], corta: true },
      (q) => isla.fondo(q, v),
    );
  }
  /** What of an island is seen in the water. */
  function reflejo(c: Lienzo, v: Vista): void {
    recto(c);
    if (!quietas.sirven()) return isla.reflejo(c, v);
    quietas.pintar(
      c,
      `reflejo ${v.isla.id}`,
      [v],
      { lazos: [v.pasto, ...v.lomas.flat()].flat(), alturas: [-ALTURA[5], 0], corta: true },
      (q) => isla.reflejo(q, v),
    );
  }

  /** The islands in sight, with as many points as they need, in the queue of each side. */
  function repartirIslas(detras: Turno[], delante: Turno[], terrazas: Terraza[]): Vista[] {
    const cerca: Vista[] = [],
      { u, caida } = cam;
    for (const i of mundo.islas()) {
      const a = angulo(punto(i.c, u)),
        m = i.rad / R;
      // Of the ones past the horizon, only what is tall comes out. And what stands on a shore goes out of the island.
      if (a - m > caida + ASOMA || !seVe(i.c, i.rad + 190)) continue;
      const px = (12 * cam.foco) / P.z,
        v = isla.aLaDistancia(i, px > 6 ? 1 : px > 3 ? 2 : 4),
        clave = Math.cos(Math.min(Math.PI, a + m)) - DEBAJO;
      if (a + m > caida) {
        detras.push({ clave, pintar: (c) => suelo(c, v, false) });
        v.lomas.forEach((ls, n) => {
          ls.forEach(([l], k) => {
            if (fin(l) > caida)
              detras.push({
                clave: Math.cos(fin(l)),
                pintar: (c) => terraza(c, v, n, k, false),
              });
          });
        });
      }
      if (a - m >= caida) continue;
      cerca.push(v);
      delante.push({ clave, pintar: (c) => suelo(c, v, true) });
      v.lomas.forEach((ls, n) => {
        ls.forEach((pieza, k) => {
          const [l] = pieza;
          if (fin(l) - (2 * l.radio) / R >= caida) return;
          const [clave, cerca] = extremos(l);
          terrazas.push({ pieza, lejos: clave, cerca, h1: ALTURA[n + 3] });
          delante.push({ clave, pintar: (c) => terraza(c, v, n, k, true) });
        });
      });
    }
    return cerca;
  }
  /** The farthest place of a line, and the nearest one. */
  function extremos({ P: L, n, c, radio }: Lazo): readonly [number, number] {
    const [x, y, z] = cam.u;
    let min = 1,
      // Over the land that is inside, the nearest place is the one under the eye.
      max = punto(c, cam.u) > Math.cos(radio / R) ? 1 : -1;
    for (let j = 0; j < n * 3; j += 3) {
      const k = L[j] * x + L[j + 1] * y + L[j + 2] * z;
      min = Math.min(min, k);
      max = Math.max(max, k);
    }
    return [min, max];
  }
  function repartirCosas(detras: Turno[], delante: Turno[]): Cosa[] {
    const [ux, uy, uz] = cam.u,
      { hor, caida } = cam,
      ultimo = Math.cos(caida + ASOMA_LO_QUE_CARGA),
      conPasto = cam.alto < SIN_PASTO,
      enElAgua: Cosa[] = [];
    for (const s of x.cosas()) {
      const k = s.p[0] * ux + s.p[1] * uy + s.p[2] * uz;
      if (k < ultimo || (s.chica && (!conPasto || k < hor))) continue;
      const hoja = s.hoja();
      if (!hoja) continue;
      ver(s.p, s.alto);
      if (!enPantalla(s.caja ?? hoja.caja, s.e, s.refleja)) continue;
      const { p, alto } = s,
        [x0, y0, x1] = hoja.caja,
        ancho = Math.max(-x0, x1) * s.e;
      (k < hor ? detras : delante).push({
        clave: k,
        pie: { p, alto, ancho, sube: -y0 * s.e },
        pintar: (c) => enPie.pintar(c, s),
      });
      if (k >= hor && s.refleja) enElAgua.push(s);
    }
    return enElAgua;
  }
  /** A long bridge may cross the horizon: each part of it goes with what is around it. The ones on this side. */
  function repartirPuentes(detras: Turno[], delante: Turno[]): SobreAgua[] {
    const ultimo = Math.cos(cam.caida + ASOMA);
    return mundo.tramos().sobreAgua.filter((o) => {
      const ks = o.pasos.map((q) => punto(q.p, cam.u)),
        aca = ks.filter((k) => k >= cam.hor),
        alla = ks.filter((k) => k < cam.hor),
        // A pier goes just behind what stands at its side.
        turno = (de: readonly number[], deAca: boolean): Turno => ({
          clave: de[de.length >> 1] - (o.tipo === 'muelle' ? 4e-4 : 0),
          pintar: (c) => puentes.sobreAgua(c, o, deAca),
        });
      if (alla.some((k) => k > ultimo)) detras.push(turno(alla, false));
      if (aca.length) delante.push(turno(aca, true));
      return aca.length > 0;
    });
  }
  function escaleras(): Turno[] {
    return mundo.escaleras().flatMap((e) => {
      ver(e.p, e.h0);
      if (!asoma() || !enPantalla(CAJA_DE_ESCALERA)) return [];
      const clave = punto(ir(e.p, e.d, -20), cam.u);
      // Its own hill does not hide it.
      const pie = { p: e.p, alto: e.h1, ancho: 24, sube: 4 };
      return [{ clave, pie, pintar: (c) => puentes.escalera(c, e) }];
    });
  }
  /** Only what has water in front of it is seen in the water. */
  function reflejar(c: Lienzo, s: Cosa): void {
    const alto = s.refleja ?? 0,
      hoja = s.hoja(),
      haciaAca = ir(s.p, alRas(por(cam.f, -1), s.p), alto * 0.75);
    if (!hoja || tiempos.edad(s.clave) < 0.4) return;
    if (altoEn(haciaAca, mundo.islas()) > ES_CLARO + 0.1) return;
    // The house in front hides it.
    if (mundo.barrio().hay(haciaAca, 60)) return;
    const ang = parado(s.p, -s.alto),
      e = P.k * s.e;
    hojas.reflejar(c, hoja, { x: P.x, y: P.y, ang, ex: e, ey: e * 0.8 }, tiempos.t(), 0.36);
  }

  return (c: Lienzo): void => {
    quietas.mirar();
    const t = tiempos.t(),
      detras: Turno[] = [],
      delante: Turno[] = [],
      terrazas: Terraza[] = [],
      cerca = repartirIslas(detras, delante, terrazas),
      enElAgua = repartirCosas(detras, delante),
      sobreAgua = repartirPuentes(detras, delante),
      deLejos = (a: Turno, b: Turno) => a.clave - b.clave;
    delante.push(...x.aire.gaviotas());
    // What is on a hill comes out over the horizon with it, and so does a mast.
    for (const o of [
      ...escaleras(),
      ...x.angie.turnos(),
      ...x.gente.turnos(),
      ...x.aire.lejanas(),
      ...x.ballena.turnos(),
      ...navio.turnos(),
    ])
      (o.clave < cam.hor ? detras : delante).push(o);

    x.cielo.pintar(c, t, { rumbo: x.mirada.rumbo, avance: x.barco.avance });
    for (const o of detras.sort(deLejos)) o.pintar(c);

    mar(c);
    for (const v of cerca) fondo(c, v);
    for (const v of cerca) reflejo(c, v);
    for (const o of sobreAgua) if (o.tipo !== 'piedras') puentes.sombra(c, o);
    if (cam.alto < SIN_REFLEJOS) for (const s of enElAgua) reflejar(c, s);
    x.agua.luces(c, t, x.mirada.rumbo, mundo.mojones());
    navio.pintarEstela(c);
    x.motas.pintarAnillos(c);
    if (cam.alto < SIN_SOMBRAS) x.aire.pintarSombras(c);

    const pintar = ordenar(terrazas);
    for (const o of delante.sort(deLejos)) pintar(c, o);
    x.motas.pintar(c);
    x.aire.pintarCercanas(c);
  };
}
