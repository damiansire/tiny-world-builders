/*
 * One frame. Two layers: the sky, painted once, and the town. The town goes piece by piece from the back to the
 * front, each one with its picture and with everything that moves on it.
 */
import { dibujarGuirnalda } from './aire';
import { crearAlcance } from './alcance';
import { crearAngie } from './angie';
import { crearApuntar } from './apuntar';
import { crearCamara } from './camara';
import { dibujarNubes, pintarCielo } from './cielo';
import { crearIdea } from './idea';
import { crearLugares } from './lugares';
import { LUGAR_EN } from './inicio';
import { crearMotas } from './motas';
import type { Mundo } from './mundo';
import { crearOleada } from './oleada';
import { crearPintor, loQueAbarca } from './pieza';
import { crearEstampas } from './plantas';
import { crearRetratos } from './retratos';
import { loQueEnsucia, type Caja } from './suelo';
import { celdas, orden } from './tablero';
import { crearTerreno } from './terreno';
import type { Dibujo, Lienzo } from './tipos';
import { crearVecinos } from './vecinos';

/** What the hand does on each frame. */
export interface EnCadaCuadro {
  /** Before anything is painted. */
  avanza(): void;
  /** Over everything: the mark of the tool. */
  pinta(ctx: Lienzo, t: number): void;
  /** While it is, every frame is drawn. */
  ocupada(): boolean;
}
export type Vista = ReturnType<typeof crearVista>;

/**
 * In milliseconds: what the pictures can take of a frame, and how long the camera is still before they begin. More
 * at the beginning does not have the town there sooner: the browser paints them later, all at once, and stops.
 */
const PARA_RETRATOS = 3,
  AL_EMPEZAR = 14,
  REPOSA = 160;
/** With nothing new, the wind and the walks are fine at half of the frames. If the world is still, much less. */
const EN_CALMA = 30,
  QUIETA = 400;

export function crearVista(escena: HTMLElement, mundo: Mundo) {
  const calma = matchMedia('(prefers-reduced-motion: reduce)'),
    quieto = () => calma.matches,
    ahora = () => performance.now() / 1000;
  const cielo = document.createElement('canvas'),
    lienzo = document.createElement('canvas'),
    ctx = lienzo.getContext('2d')!;
  escena.prepend(cielo, lienzo);

  const camara = crearCamara(),
    { cam } = camara,
    oleada = crearOleada(mundo, quieto),
    { vistas } = oleada,
    suelo = crearTerreno(oleada),
    lugares = crearLugares(),
    retratos = crearRetratos(oleada, suelo, lugares),
    estampas = crearEstampas(),
    motas = crearMotas(vistas, oleada.hilos),
    angie = crearAngie(vistas),
    vecinos = crearVecinos(mundo, vistas, quieto),
    apuntar = crearApuntar(vistas, lugares),
    idea = crearIdea(mundo, vistas, crearAlcance(vistas, apuntar), estampas, retratos, quieto),
    pintor = crearPintor(ctx, { camara, suelo, retratos, estampas, angie, vecinos, quieto });

  let mano: EnCadaCuadro | null = null,
    pedido = 0,
    ultimo = 0,
    antes = ahora(),
    visto = -1,
    /** Since when the camera is where it is. */
    llego = 0,
    faltan = true,
    /** The camera moved: when it rests, the pictures are taken again, and what it left behind is let go of. */
    sobran = true,
    primeras = true,
    listos = 0;

  // --- The size of the screen, and what is in sight ---------------------------------------------------
  function medir(): boolean {
    const W = escena.clientWidth,
      H = escena.clientHeight,
      dpr = Math.min(devicePixelRatio || 1, 2);
    if (!W || !H) return false;
    if (W === cam.W && H === cam.H && dpr === cam.dpr) return true;
    camara.medir(W, H, dpr);
    for (const l of [cielo, lienzo]) {
      l.width = Math.round(W * dpr);
      l.height = Math.round(H * dpr);
    }
    const g = cielo.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    pintarCielo(g, W, H, cam.z);
    return true;
  }
  /** How far each piece goes. It is good while the piece does not change. */
  const abarcan: { de: Dibujo; caja: Caja }[] = [];
  const seVe = (i: number): boolean => {
    const v = vistas[i];
    if (abarcan[i]?.de !== v.d) abarcan[i] = { de: v.d, caja: loQueAbarca(v, lugares) };
    const { x, y, w, h } = abarcan[i].caja,
      [x0, y0] = camara.aPantalla([x, y]);
    return x0 < cam.W && y0 < cam.H && x0 + w * cam.z > 0 && y0 + h * cam.z > 0;
  };

  /** Everything that is a picture, a bit in each frame: the zoom never stops the hand. */
  function preparar(ms: number, t: number): void {
    if (cam.ver !== visto) {
      visto = cam.ver;
      llego = ms;
      faltan = sobran = true;
    }
    if (primeras || ms - llego > REPOSA) {
      const E = cam.z * cam.dpr;
      suelo.afinar(E);
      if (retratos.afinar(E)) faltan = true;
      if (sobran && !primeras) {
        sobran = false;
        retratos.olvidar((i) => !seVe(i));
      }
    }
    const nuevo = suelo.avanzar(t, !mano?.ocupada());
    if (nuevo) {
      retratos.ensuciarTapas(nuevo);
      faltan = true;
    }
    if (lugares.listos() !== listos) {
      listos = lugares.listos();
      for (const i of LUGAR_EN.keys()) retratos.ensuciar(i);
      faltan = true;
    }
    // The ground was enough work for one frame: the pictures go in the next one.
    if (!faltan || (nuevo && !primeras)) return;
    faltan = !retratos.avanzar(orden.filter(seVe), primeras ? AL_EMPEZAR : PARA_RETRATOS);
    if (faltan || !primeras) return;
    primeras = false;
    // The rehearsal asks every rule the first time. Better now than under the first touch.
    mundo.ensayo.dibujos();
  }

  // --- One frame --------------------------------------------------------------------------------------
  function cuadro(ms: number): void {
    pedido = requestAnimationFrame(cuadro);
    if (!medir()) return;
    mano?.avanza();
    const t = ahora();
    for (const l of oleada.avanzar(t)) {
      retratos.ensuciar(l.v.c.id);
      suelo.ensuciar(loQueEnsucia(l.v.c, l.antes, l.v.d));
      if (!quieto()) motas.saltar(l, t);
      faltan = true;
    }
    const vivo =
      cam.ver !== visto ||
      faltan ||
      sobran ||
      suelo.ocupado() ||
      oleada.corre() ||
      motas.hay() ||
      estampas.faltan() ||
      pintor.tiembla() ||
      vecinos.vuelan() ||
      !!mano?.ocupada();
    if (!vivo && ms - ultimo < (quieto() ? QUIETA : EN_CALMA)) return;
    ultimo = ms;
    const dt = Math.min(0.05, t - antes),
      viento = quieto() ? 0 : t;
    antes = t;
    preparar(ms, t);
    if (quieto()) angie.parar(t);
    else angie.mover(dt, t);
    vecinos.mover(dt, t);
    pintar(t, viento, dt);
  }
  function pintar(t: number, viento: number, dt: number): void {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    estampas.empezar();
    pintor.enElPlaneta();
    angie.pedirPoses(ctx);
    dibujarNubes(ctx, false, viento);
    suelo.estamparRoca(ctx);
    suelo.estampar(ctx);
    const atadas = mundo.guirnaldas();
    for (const i of orden) {
      if (seVe(i)) pintor.pintar(vistas[i], t, viento);
      // The bunting goes with the tower that is in front: over the other one, and behind whatever is nearer.
      for (const [a, b] of atadas)
        if (i === (celdas[a].turno > celdas[b].turno ? a : b))
          dibujarGuirnalda(ctx, vistas[a], vistas[b], viento);
    }
    mano?.pinta(ctx, t);
    for (const n of vecinos.todos()) if (n.en < 0) vecinos.dibujar(ctx, n, viento);
    dibujarNubes(ctx, true, viento);
    motas.pintar(ctx, t, dt);
  }
  pedido = requestAnimationFrame(cuadro);

  return {
    lienzo,
    camara,
    oleada,
    idea,
    angie,
    ahora,
    quieto,
    /** The piece that is seen under a pixel, or -1. */
    piezaEn: (sx: number, sy: number) => apuntar.piezaEn(...camara.aMundo(sx, sy)),
    /** While a stroke writes, what it has just put hides nothing from it. */
    fijar: apuntar.fijar,
    soltar: apuntar.soltar,
    temblar: (i: number) => pintor.temblar(i, ahora()),
    enCadaCuadro(m: EnCadaCuadro): void {
      mano = m;
    },
    destruir(): void {
      cancelAnimationFrame(pedido);
      mano = null;
      idea.olvidar();
      retratos.olvidar(() => true);
      estampas.olvidar();
      suelo.destruir();
      for (const l of [cielo, lienzo]) {
        l.width = l.height = 0;
        l.remove();
      }
    },
  };
}
