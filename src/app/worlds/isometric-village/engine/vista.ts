/*
 * One frame: the sky on its own canvas and, over it, the ground, that is one picture, and everything that stands,
 * from the back to the front.
 */
import { chorros, crearAguas } from './aguas';
import { humo, nubes } from './aire';
import { crearCamara } from './camara';
import { crearCielo } from './cielo';
import { seVe, type Cosa, type Ser, type Tapa } from './cosa';
import { crearCosas } from './cosas';
import { armandose } from './edificar';
import { crearEstampas } from './estampas';
import { crearGente } from './gente';
import { crearGuia, type Apuntado } from './guia';
import { P } from './iso';
import { crearMotas } from './motas';
import type { Mundo } from './mundo';
import { crearRelieve } from './relieve';
import { crearRemache } from './remache';
import { crearSellos } from './sellos';
import { crearSiluetas } from './silueta';
import { crearSuelo } from './suelo';
import { crearTacto } from './tacto';
import { crearTiempos } from './tiempos';
import { crearTrozos } from './trozos';
import { resplandor } from './dibujo/baliza';

/** No picture of the ground is bigger than this: closer than that, it is stretched. */
const ESCALA_DEL_SUELO = 1.9;
/** At rest, the wind and the walks need half of the frames. Without movement, almost none. */
const REPOSO_MS = 30,
  QUIETO_MS = 240;
/** The most that the clocks go on in one frame: after a while in another tab, nothing jumps. In seconds. */
const TIRON = 0.06,
  TIRON_QUIETO = (QUIETO_MS / 1000) * 1.5;
export type Vista = ReturnType<typeof crearVista>;
/** What the hand does in each frame. */
export interface EnCadaCuadro {
  /** Before anything is painted. */
  avanza(): void;
  /** The grid is only seen while there is a tool in the hand. */
  conHerramienta(): boolean;
  /** Where the hand is, and what its tool shows there. */
  muestra(t: number): { readonly en: Apuntado | null; readonly marcas: readonly Ser[] };
  /** While it is, every frame is drawn. */
  ocupada(): boolean;
  /** It is down: it draws, or it moves the view. */
  toca(): boolean;
}

export function crearVista(escena: HTMLElement, mundo: Mundo) {
  const calma = matchMedia('(prefers-reduced-motion: reduce)'),
    quieto = () => calma.matches,
    fondo = document.createElement('canvas'),
    lienzo = document.createElement('canvas'),
    c = lienzo.getContext('2d')!;
  escena.prepend(fondo, lienzo);

  const camara = crearCamara(quieto),
    { cam } = camara,
    cielo = crearCielo(camara, fondo),
    tiempos = crearTiempos(quieto),
    sellos = crearSellos(),
    motas = crearMotas(quieto),
    aguas = crearAguas(mundo),
    gente = crearGente(mundo, sellos, quieto);
  const remache = crearRemache(),
    cosas = crearCosas(mundo, remache.cosa),
    guia = crearGuia(mundo, cosas, quieto),
    relieve = crearRelieve(mundo),
    suelo = crearSuelo(mundo, relieve, cosas.sombras),
    trozos = crearTrozos(suelo, relieve),
    siluetas = crearSiluetas(),
    { apuntar, alcanza, tocar } = crearTacto(mundo, cosas, siluetas),
    estampas = crearEstampas(c, camara, sellos),
    { enUnidades, vivo, flotar } = estampas;

  let mano: EnCadaCuadro | null = null,
    pedido = 0,
    antes = 0,
    ultimo = 0,
    /** The clock of the wind and the water. It stops for who asks for less movement. */
    t = quieto() ? 1 : 0,
    /** What stood there, and the raised ground, the last time that everything was put up to date. */
    puestas: readonly unknown[] = [],
    listo = false,
    descansa = false,
    claves: ReadonlySet<string> | null = null;
  /** It is asked in the frame, after the hand wrote: what the hand does is seen whole in that same frame. */
  const cambio = (): boolean => cosas.todas() !== puestas[0] || cosas.tapas() !== puestas[1];

  // --- What changed -----------------------------------------------------------------------------------
  function ponerAlDia(): void {
    puestas = [cosas.todas(), cosas.tapas()];
    const R = suelo.retocar();
    if (R) trozos.olvidar(R);
    const ahora = new Set(cosas.todas().map((o) => o.clave));
    if (claves) for (const q of ahora) if (!claves.has(q)) tiempos.nacer(q);
    claves = ahora;
    tiempos.quedan(new Set(mundo.casas().map((h) => h.id)));
  }
  function otraEscala(): void {
    sellos.escala(camara.escala());
    const e = Math.min(camara.escala(), ESCALA_DEL_SUELO);
    if (e === suelo.escalaQueViene()) return;
    // The first one cannot wait. Then the one that there is is stretched, until the new one is whole.
    if (suelo.escala()) suelo.empezar(e);
    else suelo.entero(e);
  }
  function medir(): boolean {
    const W = escena.clientWidth,
      H = escena.clientHeight,
      dpr = Math.min(2, devicePixelRatio || 1);
    if (!W || !H) return false;
    if (W === cam.W && H === cam.H && dpr === cam.dpr) return true;
    lienzo.width = Math.round(W * dpr);
    lienzo.height = Math.round(H * dpr);
    camara.medir(W, H, dpr);
    cielo.pintar();
    otraEscala();
    puestas = [];
    return true;
  }

  // --- One frame --------------------------------------------------------------------------------------
  function cosa(o: Cosa): void {
    const [x, y] = P(o.x, o.y, o.z),
      obra = o.casa && tiempos.armando(o.casa.id);
    if (o.casa && obra) {
      const dibujar = armandose(o, obra, tiempos);
      if (dibujar) {
        vivo({ en: [x, y], dibujar });
        return;
      }
      tiempos.armada(o.casa.id);
      motas.soplar('polvo', o.x, o.y + 40, o.z, 10);
    }
    const { talla, ancho } = tiempos.postura(o.clave),
      viento = o.viento ? Math.sin(t * 1.15 + (o.fase ?? 0)) * 0.016 * o.viento : 0;
    estampas.estampar(sellos.sello(o.dibujo), x, y, talla, ancho, viento);
    if (o.casa) flotar(humo(o, t));
    else if (o.que === 'fuente') {
      enUnidades();
      chorros(c, x, y, t);
    } else if (o.clave === 'baliza') {
      enUnidades();
      c.translate(x, y);
      resplandor(c, 0.5 + 0.5 * Math.sin(t * 2.2));
    }
  }

  function pintar(dt: number): void {
    const vista = camara.vista(),
      { en, marcas } = mano?.muestra(t) ?? { en: null, marcas: [] };
    sellos.empezar();
    trozos.empezar();
    estampas.empezar();
    flotar(nubes(t, true, vista));
    estampas.suelo(suelo, vista);
    enUnidades();
    aguas.brillos(c, t, vista);
    guia.puntos(c, vista);

    const vivos = [
        ...gente.todos(tiempos.ahora(), t),
        ...guia.seres(tiempos.ahora(), en),
        ...marcas,
      ].sort((a, b) => a.orden - b.orden),
      tapas = cosas.tapas();
    const tapar = (tapa: Tapa): void => {
      if (!estampas.tapa(trozos, tapa, vista)) return;
      enUnidades();
      guia.sobreTapa(c, tapa.celda);
    };
    let v = 0,
      k = 0;
    /** What goes before `orden`: raised ground, and who moves. */
    const hasta = (orden: number): void => {
      for (;;) {
        const deTapa = tapas[k]?.orden ?? Infinity,
          deVivo = vivos[v]?.orden ?? Infinity;
        if (Math.min(deTapa, deVivo) >= orden) return;
        if (deTapa <= deVivo) tapar(tapas[k++]);
        else vivo(vivos[v++]);
      }
    };
    for (const o of cosas.todas()) {
      hasta(o.orden);
      // A house that is being built goes on out of the view, or it would never end.
      if (seVe(o, vista) || (o.casa && tiempos.armando(o.casa.id))) cosa(o);
    }
    hasta(Infinity);
    enUnidades();
    aguas.caer(c, t, vista);
    motas.pintar(c, dt);
    flotar(nubes(t, false, vista));
  }

  function cuadro(ms: number): void {
    pedido = requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, Math.max(0, (ms - antes) / 1000));
    antes = ms;
    if (!medir()) return;
    mano?.avanza();
    if (remache.lista() && !listo) {
      listo = true;
      sellos.olvidar('remache');
      siluetas.olvidar('remache');
      puestas = [];
    }
    const mueve = camara.avanzar(dt);
    // Also with the hand, that does not wait for the camera.
    cielo.mover();
    const asienta = camara.asentar();
    /** The ground at the new scale is whole: it is seen now, and not in the next frame that has something else. */
    let otroSuelo = false;
    if (asienta) otraEscala();
    // While a finger or the view moves, half of the frames are only for it.
    else if (!(mueve || mano?.toca()) || (descansa = !descansa)) otroSuelo = suelo.seguir();
    const cambia = cambio();
    if (cambia) ponerAlDia();
    const activa =
      mueve ||
      otroSuelo ||
      asienta ||
      cambia ||
      motas.hay() ||
      tiempos.hayAlgo() ||
      guia.ocupada() ||
      sellos.faltan() ||
      suelo.falta() ||
      trozos.faltan() ||
      gente.llegando(tiempos.ahora()) ||
      !!mano?.ocupada();
    if (!activa && ms - ultimo < (quieto() ? QUIETO_MS : REPOSO_MS)) {
      siluetas.adelantar(cosas.todas());
      return;
    }
    const paso = Math.min(quieto() ? TIRON_QUIETO : TIRON, (ms - ultimo) / 1000);
    ultimo = ms;
    if (!quieto()) t += paso;
    tiempos.avanzar(paso);
    guia.avanzar(tiempos.ahora(), paso, !!mano?.conHerramienta());
    gente.mover(tiempos.ahora(), paso);
    pintar(paso);
  }
  pedido = requestAnimationFrame((ms) => {
    antes = ultimo = ms - 16;
    cuadro(ms);
  });

  return {
    lienzo,
    camara,
    cosas,
    gente,
    guia,
    motas,
    sellos,
    tiempos,
    quieto,
    apuntar,
    alcanza,
    tocar,
    enCadaCuadro(m: EnCadaCuadro): void {
      mano = m;
    },
    destruir(): void {
      cancelAnimationFrame(pedido);
      mano = null;
      sellos.vaciar();
      trozos.vaciar();
      suelo.destruir();
      for (const l of [fondo, lienzo]) {
        l.width = l.height = 0;
        l.remove();
      }
    },
  };
}
