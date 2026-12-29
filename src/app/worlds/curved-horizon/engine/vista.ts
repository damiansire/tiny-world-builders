/*
 * One frame. Four layers, each painted only when it has to: the sky, what is past the horizon, the plain, and
 * the terraces with everything that stands.
 */
import { computed, signal } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import { crearAguas } from './aguas';
import { crearAire } from './aire';
import { crearAlaVista } from './a-la-vista';
import { crearApuntar } from './apuntar';
import { crearCamara } from './camara';
import { crearCielo } from './cielo';
import { crearContornos, type Lazo } from './contornos';
import { crearCosas } from './cosas';
import { crearGente } from './gente';
import { crearGiro } from './giro';
import { ALZA, C, MU } from './mapa';
import { crearMotas } from './motas';
import type { Mundo } from './mundo';
import { crearPasto } from './pasto';
import { crearPlano } from './plano';
import { crearPuentes } from './puentes';
import { crearRejilla } from './rejilla';
import { separar, type Pieza, type Relieve } from './relieve';
import { crearSellos } from './sellos';
import { crearSombras } from './sombras';
import { crearSuelo } from './suelo';
import { crearSurgir, salenAntes } from './surgir';
import { crearTerrazas } from './terrazas';
import { crearTiempos } from './tiempos';
import type { Lienzo } from './tipos';

export type Vista = ReturnType<typeof crearVista>;
/** What the hand does on each frame. */
export interface EnCadaCuadro {
  /** Before anything is painted. */
  avanza(): void;
  /** Over everything: the mark of the tool. */
  pinta(ctx: Lienzo, t: number): void;
  /** While it is, every frame is drawn. */
  ocupada(): boolean;
}
interface Foto {
  readonly lienzo: HTMLCanvasElement;
  readonly x: number;
  readonly y: number;
}

export function crearVista(escena: HTMLElement, mundo: Mundo) {
  const calma = matchMedia('(prefers-reduced-motion: reduce)'),
    quieto = () => calma.matches;
  const capas = [0, 1, 2, 3].map(() => document.createElement('canvas')),
    [cielo, atras, llano, frente] = capas.map((c) => c.getContext('2d')!);
  escena.prepend(...capas);
  const lienzo = capas[3];

  const camara = crearCamara(),
    { cam, bordeEn, seVe, proyectado } = camara,
    contornos = crearContornos(),
    tiempos = crearTiempos(),
    plano = crearPlano(camara),
    rejilla = crearRejilla(camara),
    sellos = crearSellos(),
    giro = crearGiro(camara, quieto);
  const pasto = crearPasto(mundo, camara, plano, rejilla),
    sombras = crearSombras(camara, plano, tiempos),
    suelo = crearSuelo(mundo, camara, plano, rejilla, pasto),
    terrazas = crearTerrazas(camara, plano, suelo, sombras),
    fondo = crearCielo(camara, plano, terrazas);
  const puentes = crearPuentes(camara, plano, tiempos, quieto),
    aguas = crearAguas(camara, plano, quieto),
    cosas = crearCosas(mundo, camara, plano, sellos, tiempos, puentes, aguas, quieto);
  const gente = crearGente(mundo, camara, plano, sellos, tiempos, quieto),
    aire = crearAire(mundo, plano, sellos, quieto),
    motas = crearMotas(camara, quieto),
    surgir = crearSurgir(mundo, tiempos, quieto),
    aLaVista = crearAlaVista(camara),
    apuntar = crearApuntar(mundo, camara, rejilla);

  /** Where the grid is looked at from. It jumps a few cells: tracing the ground again is what costs the most. */
  const ventana = signal({ i: 0, j: 0 }, { equal: (a, b) => a.i === b.i && a.j === b.j });
  const relieve = computed(() => {
    const { agua, camino, enPlaza } = mundo.entorno();
    return separar({ tierra: surgir.tierra(), agua, camino, enPlaza }, ventana(), contornos);
  });
  /** Everything that is painted once and stays: when this changes, it is painted again. */
  const hecho = computed(() => ({ g: relieve(), cosas: cosas(), senderos: mundo.senderos() }));

  let mano: EnCadaCuadro | null = null,
    pedido = 0,
    antes = 0,
    ultimo = 0,
    t = 0,
    vista = -1,
    pintado: unknown = null,
    obras = 0,
    brotaba = false;

  // --- What was painted and is as it was, is not painted again ----------------------------------------
  /** A piece of ground while the camera is still, by its outline. */
  interface Quieta {
    /** All that decides how it looks. */
    readonly partes: readonly unknown[];
    /** For how many frames it has been like that, and its picture when it is worth to have one. */
    cuadros: number;
    foto?: Foto | null;
  }
  let quietas = new Map<readonly Lazo[], Quieta>(),
    delLlano: readonly unknown[] = [];
  const libres: HTMLCanvasElement[] = [];
  const iguales = (a: readonly unknown[], b: readonly unknown[]): boolean =>
    a.length === b.length && a.every((x, k) => x === b[k]);
  function soltar({ foto }: Quieta): void {
    if (foto) libres.push(foto.lienzo);
  }
  function olvidarFotos(): void {
    quietas.forEach(soltar);
    quietas.clear();
    delLlano = [];
  }
  /** The box where a terrace is seen, in pixels of the canvas. */
  function cajaDe(z: Pieza): readonly [x0: number, y0: number, x1: number, y1: number] {
    const dpr = plano.dpr(),
      m = 60 * cam.S;
    let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
    for (const l of z.borde)
      for (const h of [z.nivel, z.nivel - 1]) {
        const { x, y } = proyectado(l, h * ALZA);
        for (let k = 0; k < l.n; k++) {
          x0 = Math.min(x0, x[k]);
          x1 = Math.max(x1, x[k]);
          y0 = Math.min(y0, y[k]);
          y1 = Math.max(y1, y[k]);
        }
      }
    return [
      Math.max(0, Math.floor((x0 - m) * dpr)),
      Math.max(0, Math.floor((y0 - m) * dpr)),
      Math.min(lienzo.width, Math.ceil((x1 + m) * dpr)),
      Math.min(lienzo.height, Math.ceil((y1 + m) * dpr)),
    ];
  }
  function partesDe(z: Pieza, g: Relieve): readonly unknown[] {
    const dpr = plano.dpr(),
      [x0, y0, x1, y1] = z.nivel ? cajaDe(z) : [0, 0, lienzo.width, lienzo.height];
    return [sombras.firmaEn(x0 / dpr, y0 / dpr, x1 / dpr, y1 / dpr), ...suelo.partes(z, g)];
  }
  /** The camera did not move: which terraces are as they were. */
  function revisar(g: Relieve, cambia: boolean): void {
    const antes = quietas;
    quietas = new Map();
    for (const z of g.terrazas) {
      if (!z.borde.some((l) => seVe(l))) continue;
      let q = antes.get(z.borde);
      if (!q || cambia) {
        const partes = partesDe(z, g);
        if (!q || !iguales(partes, q.partes)) q = { partes, cuadros: 0 };
      }
      q.cuadros++;
      quietas.set(z.borde, q);
    }
    for (const [borde, q] of antes) if (quietas.get(borde) !== q) soltar(q);
  }
  function sacarFoto(z: Pieza, g: Relieve): Foto | null {
    const [x0, y0, x1, y1] = cajaDe(z);
    if (x1 <= x0 || y1 <= y0) return null;
    const foto = libres.pop() ?? document.createElement('canvas');
    foto.width = x1 - x0;
    foto.height = y1 - y0;
    plano.desde(x0, y0, () => terrazas.pintar(foto.getContext('2d')!, z, g, true));
    return { lienzo: foto, x: x0, y: y0 };
  }
  function terraza(z: Pieza, g: Relieve): void {
    const q = quietas.get(z.borde);
    if (q && q.cuadros > 2 && q.foto === undefined) q.foto = sacarFoto(z, g);
    if (q?.foto) {
      frente.setTransform(1, 0, 0, 1, 0, 0);
      frente.drawImage(q.foto.lienzo, q.foto.x, q.foto.y);
    } else if (q?.foto === undefined) terrazas.pintar(frente, z, g, false);
  }

  // --- One frame --------------------------------------------------------------------------------------
  function medir(): [W: number, H: number] {
    const W = escena.clientWidth,
      H = escena.clientHeight,
      dpr = Math.min(2, devicePixelRatio || 1);
    if (W && H && (W !== cam.W || H !== cam.H || dpr !== plano.dpr())) {
      plano.escala(dpr);
      for (const c of capas) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      }
      vista = -1;
    }
    return [W, H];
  }
  function limpiar(ctx: Lienzo): void {
    plano.suelto(ctx);
    ctx.clearRect(0, 0, cam.W, cam.H);
  }
  function cuadro(ms: number): void {
    pedido = requestAnimationFrame(cuadro);
    const real = Math.max(0, (ms - antes) / 1000),
      [W, H] = medir();
    antes = ms;
    if (!W || !H) return;
    mano?.avanza();
    giro.avanzar(Math.min(0.05, real), real, W, H);
    ventana.set({
      i: 2 * Math.floor((cam.u - MU / 2) / C / 2 + 0.5),
      j: 3 * Math.floor(cam.desde / C / 3),
    });
    const brota = tiempos.brotando() || surgir.hay(),
      listas = sellos.listas(),
      movida = cam.ver !== vista,
      cambia = movida || pintado !== hecho() || brota || brotaba || listas !== obras;
    // At rest, the wind and the walks need half of the frames.
    if (!cambia && !motas.hay() && !mano?.ocupada() && ms - ultimo < 30) return;
    const paso = Math.min(0.06, (ms - ultimo) / 1000);
    ultimo = ms;
    if (!quieto()) t += paso;
    tiempos.avanzar(paso);
    surgir.avanzar();
    gente.andar(paso, t);
    const g = relieve();
    aLaVista.mirar(g, cosas(), gente.todos(), aire(t));

    if (movida) fondo.pintar(cielo);
    pintarAtras(g);
    if (cambia) sombras.juntar(aLaVista);
    if (movida) olvidarFotos();
    else revisar(g, cambia);
    if (cambia) {
      const partes = movida ? [] : partesDe(g.llano, g);
      if (movida || !iguales(partes, delLlano)) {
        limpiar(llano);
        terrazas.llano(llano, g);
      }
      delLlano = partes;
    }
    vista = cam.ver;
    pintado = hecho();
    obras = listas;
    brotaba = brota;
    pintarFrente(g);
    plano.suelto(frente);
    motas.pintar(frente, paso);
    mano?.pinta(frente, t);
  }
  /** Some of it is past the horizon, that is nearer at the sides. */
  function asoma({ u0, u1, v1 }: Lazo): boolean {
    const m = cam.uMedio;
    return [u0, u1].some((u) => v1 > bordeEn(limitar(u, cam.u - m, cam.u + m)));
  }
  /** What is past the horizon, the farthest first. */
  function pintarAtras(g: Relieve): void {
    limpiar(atras);
    const detras: { readonly v: number; pinta(): void }[] = aLaVista.lista
      .filter((o) => o.en.d > 0)
      .map((o) => ({ v: o.en.v, pinta: () => aLaVista.pintar(atras, o, t) }));
    for (const z of g.terrazas)
      if (z.borde.some(asoma))
        detras.push({
          v: (g.j0 + z.jmin) * C + z.nivel,
          pinta() {
            plano.suelto(atras);
            terrazas.paredes(atras, z, true);
          },
        });
    for (const x of detras.sort((a, b) => b.v - a.v)) x.pinta();
  }
  /** Each thing goes right before the terrace that hides its feet. */
  function pintarFrente(g: Relieve): void {
    limpiar(frente);
    const porTapa = new Map<number, (typeof aLaVista.lista)[number][]>(),
      ultima = g.terrazas.length;
    for (const o of aLaVista.lista) {
      if (o.en.d > 0 && !o.en.asoma) continue;
      const k = Math.min(o.en.tapa, ultima),
        suyas = porTapa.get(k);
      if (suyas) suyas.push(o);
      else porTapa.set(k, [o]);
    }
    const suben = surgir.enOrden(g, contornos, aLaVista, terrazas);
    for (let k = 0; k <= ultima; k++) {
      const aqui = suben.filter((s) => Math.min(s.tapa, ultima) === k);
      for (const o of porTapa.get(k) ?? []) {
        for (const s of salenAntes(aqui, o)) s.pinta(frente);
        aLaVista.pintar(frente, o, t, o.en.asoma);
      }
      for (const s of aqui) s.pinta(frente);
      const z = g.terrazas[k];
      if (z?.borde.some((l) => seVe(l))) terraza(z, g);
    }
  }
  pedido = requestAnimationFrame((ms) => {
    antes = ultimo = ms - 16;
    cuadro(ms);
  });

  return {
    lienzo,
    camara,
    contornos,
    giro,
    gente,
    motas,
    plano,
    sellos,
    surgir,
    tiempos,
    relieve,
    aLaVista,
    /** The ground under a pixel. */
    suelo: (x: number, y: number) => apuntar(x, y, relieve()),
    enCadaCuadro(m: EnCadaCuadro): void {
      mano = m;
    },
    destruir(): void {
      cancelAnimationFrame(pedido);
      mano = null;
      olvidarFotos();
      fondo.destruir();
      pasto.destruir();
      sombras.destruir();
      sellos.vaciar();
      for (const c of [...capas, ...libres]) {
        c.width = c.height = 0;
        c.remove();
      }
    },
  };
}
