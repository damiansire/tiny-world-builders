/*
 * One frame. What is still is one picture; over it only the rectangles where something moved are painted
 * again. While the camera, the book or the hand move, all of it is.
 */
import type { Actor } from './actor';
import { crearAire } from './aire';
import { crearAngie } from './angie';
import { tocan, unir } from './cajas';
import { crearCamara, type Proyeccion } from './camara';
import { en, nivel } from './campo';
import { crearFondo } from './fondo';
import { crearGiro } from './giro';
import { crearHorno } from './horno';
import type { Mundo } from './mundo';
import { HOJA, PAGINA_H, TOPE } from './pagina';
import { CREMA, crearTallerDePapel, soltar } from './papel';
import { crearPiezas } from './piezas';
import { crearPintor } from './pintar-piezas';
import { crearRecortes } from './recortes';
import { AGUA_H, alturaDe } from './suelo';
import type { Lienzo, Papel, Pieza, Punto, Rect } from './tipos';
import { moverConElViento } from './viento';

/** With more places than these, painting everything is cheaper. */
const MUCHAS = 140;
/** How many cut-outs can be painted again in one frame: each one goes through several canvases. */
const POR_CUADRO = 3;

export type Vista = ReturnType<typeof crearVista>;
/** What the hand does on each frame. */
export interface EnCadaCuadro {
  /** Before anything is painted. */
  avanza(dt: number): void;
  /** While it is, every frame is painted whole. */
  ocupada(): boolean;
  /** The wet ink: on the ground, and over what stands there. */
  debajo(c: Lienzo): void;
  encima(c: Lienzo): void;
  /** The book has just been opened. */
  abrio(): void;
}

export function crearVista(escena: HTMLElement, mundo: Mundo) {
  const calma = matchMedia('(prefers-reduced-motion: reduce)'),
    quieto = (): boolean => calma.matches;
  const lienzo = document.createElement('canvas'),
    copia = document.createElement('canvas'),
    ctx = lienzo.getContext('2d', { alpha: false })!,
    quietas = copia.getContext('2d', { alpha: false })!;
  escena.prepend(lienzo);

  let ahora = 0;
  const reloj = (): number => ahora,
    camara = crearCamara(quieto),
    papel = crearTallerDePapel(),
    recortes = crearRecortes(papel),
    giro = crearGiro(reloj, quieto),
    horno = crearHorno(mundo, camara, papel, recortes),
    aire = crearAire(camara, reloj, quieto),
    pintor = crearPintor(camara, papel, giro, horno),
    pintarFondo = crearFondo(camara, horno, giro, pintor, recortes, papel),
    angie = crearAngie(mundo, camara, giro, recortes, papel, quieto);
  const piezas = crearPiezas(reloj, recortes, quieto, ({ p, h }) =>
    aire.soltar(p.x, p.z - 30, h, [CREMA, '#f2ab41', '#f29cbf'], 9),
  );

  let mano: EnCadaCuadro | null = null,
    pedido = 0,
    ultimo = 0,
    empezo = false,
    /** The world that is standing. */
    visto: Papel | null = null,
    /** Where the hand was when it wrote. */
    origen: Punto | null = null,
    /** The book opens as soon as its ground is painted. */
    porAbrir = false,
    /** The wet ink of a stroke that is over, until the ground has it. */
    secando: ((c: Lienzo) => void) | null = null;
  /** The still picture is old, or all of the screen is. */
  let fondoViejo = true,
    todo = true,
    quietaDesde = 0,
    enReposo = false,
    obras = 0,
    /** The clock of the wind, and what it moves. */
    t = 0,
    viento: Actor[] = [],
    caminante: Actor | null = null,
    /** What moved in the last frame has to be covered too. */
    previas: Rect[] = [];

  function medir(): boolean {
    const w = escena.clientWidth,
      h = escena.clientHeight,
      dpr = Math.min(2, devicePixelRatio || 1);
    if (!w || !h) return false;
    if (w === camara.ancho() && h === camara.alto() && dpr === camara.dpr()) return true;
    for (const c of [lienzo, copia]) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    camara.medir(w, h, dpr);
    horno.otroTamano();
    horno.pedirEscala();
    // What was being prepared had another size: all of it begins again.
    if (!empezo) visto = null;
    fondoViejo = true;
    return true;
  }
  /** The paper takes what the world says. While a sheet flies, the ground waits for it. */
  function mirarElMundo(): void {
    if (!mundo.abierto()) {
      if (giro.plano() && horno.hornearTinta()) fondoViejo = true;
      return;
    }
    const p = mundo.papel();
    if (p !== visto && !aire.llegando()) {
      piezas.levantar(p, origen, porAbrir || !empezo);
      visto = p;
      fondoViejo = true;
    }
    // Also when only its size is old: the view may have moved while the book was flat.
    if (visto) horno.pedirSuelo(visto);
    if (!porAbrir || horno.faltaSuelo()) return;
    porAbrir = false;
    giro.empezar(true);
  }
  /** The first time everything has to be painted before the book is seen. */
  function preparar(ms: number): void {
    if (!visto) {
      mirarElMundo();
      for (const d of piezas.orden())
        horno.encargar(() => {
          if (d.recorte) papel.listo(d.recorte, true);
        });
      // The roll uncovers it.
      horno.encargar(() => horno.hornearTinta());
    }
    do horno.avanzar();
    while (horno.trabaja() && performance.now() - ms < 10);
    pintarFondo(ctx, []);
    if (horno.trabaja()) return;
    empezo = true;
    giro.empezar(true);
  }

  // --- One frame --------------------------------------------------------------------------------------
  function cuadro(ms: number): void {
    pedido = requestAnimationFrame(cuadro);
    // At rest, the wind and the walk need half of the frames.
    if (enReposo && ms - ultimo < 30) return;
    const dt = Math.min(0.05, Math.max(0, (ms - ultimo) / 1000));
    ultimo = ms;
    if (!medir()) return;
    if (!empezo) return preparar(performance.now());
    ahora += dt;
    mano?.avanza(dt);
    if (papel.otroCuadro(POR_CUADRO)) fondoViejo = true;

    const mueve = camara.avanzar(dt, giro.corre());
    if (mueve) quietaDesde = ahora;
    else if (ahora - quietaDesde > 0.16 && horno.pedirEscala()) fondoViejo = true;
    if (horno.avanzar()) fondoViejo = true;
    if (obras !== recortes.cargadas()) {
      obras = recortes.cargadas();
      piezas.buscarRecortes();
      fondoViejo = true;
    }
    mirarElMundo();
    if (!horno.faltaSuelo()) secando = null;
    const abria = giro.abre();
    if (giro.acabo()) {
      fondoViejo = true;
      if (abria) mano?.abrio();
    }
    const { vivas, cambia } = piezas.avanzar(dt);
    if (cambia) fondoViejo = true;
    if (!quieto() && !giro.corre() && !giro.plano()) piezas.soplar();
    const habiaAire = aire.hay();
    aire.avanzar(dt, !horno.faltaSuelo() && visto === mundo.levantado());
    angie.mover(dt);
    if (!quieto()) t += dt;

    const habia = [...viento, caminante],
      gira = giro.corre();
    viento =
      visto && giro.listo() && giro.ola(300) > 0.98
        ? moverConElViento(t, visto, piezas.orden(), camara, recortes, papel)
        : [];
    caminante = angie.actor();
    enReposo = false;
    if (mueve || gira) {
      pintarFondo(ctx, piezas.orden());
      terminar();
      fondoViejo = true;
      return;
    }
    if (fondoViejo) {
      pintarFondo(quietas, piezas.orden());
      fondoViejo = false;
      todo = true;
      for (const d of piezas.orden()) d.pantalla = pintor.caja(d);
    }
    const sucias = [...habia, ...viento, caminante].flatMap((a) => (a ? [a.caja] : [])),
      suyas = vivas
        ? piezas.orden().flatMap((d) => (d.anim || d.mece ? [pintor.cajaViva(d)] : []))
        : [];
    sucias.push(...suyas, ...previas);
    previas = suyas;
    if (todo || mano?.ocupada() || secando || habiaAire || sucias.length > MUCHAS) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(copia, 0, 0);
      terminar();
      todo = !!mano?.ocupada() || secando !== null || aire.hay();
      enReposo = !todo && !vivas;
      return;
    }
    remendar(unir(sucias, camara.ancho(), camara.alto(), camara.dpr()));
    enReposo = !vivas && !horno.trabaja();
  }
  function remendar(cajas: readonly Rect[]): void {
    const dpr = camara.dpr();
    for (const caja of cajas) {
      const [x, y, w, h] = caja.map((n) => Math.round(n * dpr));
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.drawImage(copia, x, y, w, h, x, y, w, h);
      pintarLoDePie(caja);
      ctx.restore();
    }
  }
  /** Over the still picture: the ink that is wet, what stands, the hand and the air. */
  function terminar(): void {
    secando?.(ctx);
    mano?.debajo(ctx);
    pintarLoDePie(null);
    mano?.encima(ctx);
    aire.pintar(ctx);
  }
  /** From the farthest to the nearest, each one that moves in its place. */
  function pintarLoDePie(caja: Rect | null): void {
    const orden = giro.plano() ? [] : piezas.orden(),
      actores = caminante ? [...viento, caminante] : viento,
      vivos = actores.filter((a) => !caja || tocan(a.caja, caja)).sort((a, b) => b.z - a.z),
      seVe = (q: Rect): boolean => !caja || tocan(q, caja);
    for (const d of orden) if (d.anim && seVe(pintor.cajaViva(d))) pintor.sombra(ctx, d);
    for (const a of vivos) a.sombra(ctx);
    let k = 0;
    for (const d of orden) {
      if (caja && !seVe(d.anim ? pintor.cajaViva(d) : d.pantalla)) continue;
      while (k < vivos.length && vivos[k].z > d.p.z) vivos[k++].pintar(ctx);
      pintor.pieza(ctx, d);
    }
    while (k < vivos.length) vivos[k++].pintar(ctx);
  }

  pedido = requestAnimationFrame((ms) => {
    ultimo = ms - 16;
    cuadro(ms);
  });

  const enMarcha = (): boolean => !empezo || porAbrir || giro.corre();
  return {
    lienzo,
    /** The book is not still: nobody can write on it. */
    enMarcha,
    ahora: reloj,
    aire,
    camara,
    giro,
    papel,
    piezas,
    quieto,
    recortes,
    /** What is written next lifts the paper from here. */
    desde(p: Punto | null): void {
      origen = p;
    },
    /** That ink stays wet until the ground is painted with it. */
    secar(tinta: (c: Lienzo) => void): void {
      if (mundo.abierto()) secando = tinta;
    },
    /** What is under a pixel: the highest sheet that is seen there. */
    mirar(X: number, Y: number): { readonly x: number; readonly z: number; readonly h: number } {
      const lugar = (h: number) => {
        const [x, z] = camara.alPlano(X, Y, h);
        return { x, z, h };
      };
      if (!mundo.abierto()) return lugar(PAGINA_H);
      const f = mundo.altura();
      for (let k = TOPE; k >= 0; k--) {
        const q = lugar(k * HOJA);
        if (en(f, q.x, q.z) >= k - 0.5) return q;
      }
      return lugar(AGUA_H);
    },
    /** The piece whose card is seen under a pixel, looking through the ones of `aTraves`. */
    sobre(X: number, Y: number, aTraves: readonly Pieza['tipo'][] = []): Pieza | null {
      if (!mundo.abierto()) return null;
      const orden = piezas.orden(),
        f = mundo.altura();
      for (let k = orden.length - 1; k >= 0; k--) {
        const d = orden[k];
        if (d.anim?.a === 0 || aTraves.includes(d.p.tipo) || !pintor.cubre(d, X, Y)) continue;
        // A hill in front of its feet hides a part.
        const tapa = d.delante.some(({ nivel: n }) => {
          const [x, z] = camara.alPlano(X, Y, alturaDe(n));
          return z < d.p.z && en(f, x, z) >= n - 0.5;
        });
        if (!tapa) return d.p;
      }
      return null;
    },
    /** How high the ink goes at a place. */
    alto: (x: number, z: number): number =>
      mundo.abierto() ? alturaDe(nivel(mundo.altura(), x, z)) : PAGINA_H,
    /** Draws on the ground in units that the zoom has already. */
    conTinta(c: Lienzo, dibujar: (P: Proyeccion) => void): void {
      const { cam, pr } = camara,
        k = cam.Z * camara.dpr();
      c.save();
      c.setTransform(k, 0, 0, k, 0, 0);
      dibujar((x, z, h) => {
        const [X, Y] = pr(x, z, h);
        return [X / cam.Z, Y / cam.Z];
      });
      c.restore();
    },
    /** Opens the book, or closes it. False while it is already moving. */
    alternar(): boolean {
      if (enMarcha()) return false;
      if (mundo.abierto()) {
        horno.hornearTinta();
        mundo.abierto.set(false);
        aire.olvidar();
        secando = null;
        giro.empezar(false);
      } else {
        origen = null;
        porAbrir = true;
        mundo.abierto.set(true);
      }
      return true;
    },
    enCadaCuadro(m: EnCadaCuadro): void {
      mano = m;
    },
    destruir(): void {
      cancelAnimationFrame(pedido);
      mano = null;
      piezas.destruir();
      pintor.destruir();
      horno.destruir();
      papel.destruir();
      soltar(lienzo, copia);
      lienzo.remove();
    },
  };
}
