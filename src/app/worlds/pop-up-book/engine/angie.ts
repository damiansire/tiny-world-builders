/* Angie walks along the paths. She goes over what the paper made there: a bridge, a stair, another sheet. */
import { limitar } from '../../../drawings/azar';
import { crearActor, type Actor } from './actor';
import { moja, nivel } from './campo';
import type { Camara } from './camara';
import type { Giro } from './giro';
import { fino, huellasDe, visitar } from './lineas';
import type { Mundo } from './mundo';
import { PAGINA_H } from './pagina';
import type { Recorte, TallerDePapel } from './papel';
import { altoDelPuente, altoEnEscalera } from './pliegues';
import type { Recortes } from './recortes';
import { alturaDe } from './suelo';
import type { Papel, Punto, Tramo } from './tipos';

/** Steps of a path each second, and how far she turns, in degrees. */
const PASEA = 6.2,
  GIRA = 72,
  CADA = 10;

/** Where one path touches another: from the step i of `de` one can go on to the step j of `a`. */
interface Union {
  readonly de: number;
  readonly i: number;
  readonly a: number;
  readonly j: number;
}
function unionesDe(tramos: readonly Tramo[]): Union[] {
  const todas = huellasDe(tramos);
  return todas.flatMap((p) => {
    const mejor = new Map<number, { readonly j: number; readonly d: number }>();
    visitar(todas, p.x, p.z, 14, (q, d) => {
      if (q.l !== p.l && d < (mejor.get(q.l)?.d ?? 14)) mejor.set(q.l, { j: q.i, d });
    });
    return [...mejor].map(([a, { j }]) => ({ de: p.l, i: p.i, a, j }));
  });
}
/** How high she steps at a place, with the book open. */
function alturaAlPasar({ altura, puentes, escaleras }: Papel, [x, z]: Punto): number {
  let mejor = moja(altura, x, z) ? 60 : 1,
    h: number | null = null;
  for (const b of puentes)
    b.puntos.forEach((p, k) => {
      const d = Math.hypot(p[0] - x, p[1] - z);
      if (d >= mejor) return;
      mejor = d;
      h = altoDelPuente(b, k);
    });
  if (h !== null) return h;
  let alto = alturaDe(Math.max(0, nivel(altura, x, z)));
  for (const s of escaleras) alto = Math.max(alto, altoEnEscalera(s, x, z) ?? 0);
  return alto;
}

export function crearAngie(
  mundo: Mundo,
  camara: Camara,
  giro: Giro,
  recortes: Recortes,
  papel: TallerDePapel,
  quieto: () => boolean,
) {
  const yo = { x: 130, z: 620, h: 0, yaw: 0, paso: 0, camina: false };
  let camino: readonly Tramo[] | null = null,
    lineas: readonly (readonly Punto[])[] = [],
    uniones: readonly Union[] = [],
    /** Her line, the step she is at, which way she goes, for how long, and how long she still rests. */
    t = 0,
    i = 0,
    va = 1,
    lleva = 0,
    descansa = 0,
    /** How high she stood when the book was open: from there she goes down with the paper. */
    piso = 0,
    retrato: Recorte | null = null,
    pose = 0;

  function mirarCaminos(): void {
    if (mundo.camino() === camino) return;
    camino = mundo.camino();
    lineas = camino.map((l) => fino(l.puntos));
    uniones = unionesDe(camino);
    let mejor = Infinity;
    for (const p of huellasDe(camino)) {
      const d = Math.hypot(p.x - yo.x, p.z - yo.z);
      if (d >= mejor) continue;
      mejor = d;
      t = p.l;
      i = p.i;
    }
  }
  /** One more step. Where two paths touch she may take the other one, and at the end she rests. */
  function andar(dt: number): void {
    const ultimo = lineas[t].length - 1,
      antes = Math.round(i);
    i += va * dt * PASEA;
    yo.paso += dt * 9;
    lleva += dt;
    const k = Math.round(i);
    if (k === antes || lleva < 1.1) return;
    const salidas = uniones.filter((u) => u.de === t && u.i === limitar(k, 0, ultimo)),
      fin = k <= 0 || k >= ultimo;
    if (salidas.length && (fin || Math.random() < 0.3)) {
      const u = salidas[Math.floor(Math.random() * salidas.length)],
        n = lineas[u.a].length;
      t = u.a;
      i = u.j;
      va = u.j < 8 ? 1 : u.j > n - 9 ? -1 : Math.random() < 0.5 ? 1 : -1;
      lleva = 0;
    } else if (fin) {
      va = k <= 0 ? 1 : -1;
      descansa = 1.2 + Math.random() * 1.6;
      lleva = 0;
    }
  }
  /** Every pose is a picture that has to load: asked for one by one, she never loses her face. */
  function ensayar(): void {
    if (pose > GIRA) return;
    recortes.angie(pose, 0, false);
    pose = pose > 0 ? -pose : CADA - pose;
  }
  /** Along her line, looking at where she goes. */
  function pasear(dt: number, ir: number): Punto {
    if (quieto()) i = limitar(i, 0, lineas[t].length - 1);
    else if (descansa > 0) descansa -= dt;
    else {
      yo.camina = true;
      andar(dt);
    }
    const l = lineas[t],
      punto = (k: number): Punto => l[limitar(Math.round(k), 0, l.length - 1)],
      p = punto(i),
      sigue = punto(Math.round(i) + va * 3),
      dx = sigue[0] - p[0],
      dz = sigue[1] - p[1];
    yo.x += (p[0] - yo.x) * ir;
    yo.z += (p[1] - yo.z) * ir;
    if (descansa > 0 || quieto()) yo.yaw -= yo.yaw * ir * 0.6;
    else if (Math.hypot(dx, dz) > 2) {
      const yaw = limitar((Math.atan2(dx, -dz * 0.8) * 180) / Math.PI, -GIRA, GIRA);
      yo.yaw += (yaw - yo.yaw) * ir * 0.7;
    }
    return p;
  }
  return {
    mover(dt: number): void {
      ensayar();
      mirarCaminos();
      yo.camina = false;
      const ir = quieto() ? 1 : 1 - Math.exp(-dt * 9),
        // Without any path she waits, but the page still moves under her feet.
        p: Punto = lineas[t] ? pasear(dt, ir) : [yo.x, yo.z],
        m = mundo.levantado();
      if (m) piso = alturaAlPasar(m, p);
      if (giro.corre()) yo.h = giro.alto(Math.max(piso, 0), yo.z - 40);
      // The page is still flat while the sheets of a book that opens are painted.
      else yo.h += ((giro.plano() ? PAGINA_H : piso) - yo.h) * ir;
      retrato = recortes.angie(Math.round(yo.yaw / CADA) * CADA, yo.paso, yo.camina) ?? retrato;
    },
    actor: (): Actor | null =>
      retrato && crearActor(camara, papel.listo(retrato), yo, { suelo: yo.h, talla: 1.14 }),
  };
}
