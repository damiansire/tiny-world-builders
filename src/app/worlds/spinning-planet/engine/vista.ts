/*
 * One frame. The sky is painted once, and the ground is a picture until the planet turns or changes. Over them,
 * from the rim to us, goes everything that stands, with the grass of each distance in between.
 */
import { TAU, type Lienzo } from '../../../drawings/pincel';
import { crearAire } from './aire';
import { crearAndar } from './andar';
import { crearAngie } from './angie';
import { crearApuntar } from './apuntar';
import { crearCamara } from './camara';
import { pintarCielo } from './cielo';
import { crearCosas, type Cosa } from './cosas';
import { caja, crearFotos } from './fotos';
import { crearGiro } from './giro';
import { CAPAS, crearHierba } from './hierba';
import { PLAZA } from './lugares';
import { R } from './malla';
import { crearMotas } from './motas';
import type { Mundo } from './mundo';
import { crearNaves, humo } from './naves';
import { crearOrden, type Turno } from './orden';
import { crearPaisaje } from './paisaje';
import { sitioDe } from './puentes';
import { crearRecorte, type Sitio } from './recorte';
import { SOMBRA, sombra } from './sombras';
import { crearSuelo } from './suelo';
import { crearTapar } from './tapar';
import { crearTiempos } from './tiempos';
import { crearTrazo } from './trazo';
import { crearTren } from './tren';
import { norma } from './vector';
import { crearVivas } from './vivas';
import { crearVolumen } from './volumen';

export type Vista = ReturnType<typeof crearVista>;
/** What the hand does on each frame. */
export interface EnCadaCuadro {
  /** Before anything is painted. */
  avanza(dt: number): void;
  /** On the ground, under what stands. */
  marca(ctx: Lienzo, t: number): void;
  /** Over what stands. */
  encima(ctx: Lienzo, t: number): void;
  /** While it is, every frame is drawn. */
  ocupada(): boolean;
}

/** Where the moon is when the planet is first seen: behind it, on the left. */
const LUNA = norma([-1.02, 0.6, -0.92]);

export function crearVista(escena: HTMLElement, mundo: Mundo) {
  const calma = matchMedia('(prefers-reduced-motion: reduce)'),
    quieto = () => calma.matches;
  const [cielo, lienzo, fondo] = [0, 1, 2].map(() => document.createElement('canvas')),
    ctx = lienzo.getContext('2d')!,
    alFondo = fondo.getContext('2d')!;
  escena.prepend(cielo, lienzo);

  const camara = crearCamara(),
    { cam, cerca } = camara,
    volumen = crearVolumen(camara),
    { f, tono } = volumen,
    trazo = crearTrazo(camara),
    paisaje = crearPaisaje(mundo),
    cosas = crearCosas(mundo, paisaje, camara),
    tiempos = crearTiempos(quieto),
    tapar = crearTapar(mundo, camara),
    orden = crearOrden(cosas, camara, tapar),
    fotos = crearFotos(camara, volumen);
  const suelo = crearSuelo(mundo, paisaje, camara, trazo, tono),
    hierba = crearHierba(mundo, camara, tapar, tono),
    andar = crearAndar(mundo, paisaje),
    angie = crearAngie(mundo, andar, quieto),
    naves = crearNaves(mundo, camara, quieto),
    tren = crearTren(mundo, andar, quieto),
    recorte = crearRecorte(camara, suelo),
    vivas = crearVivas({ camara, volumen, recorte, tapar, angie, tren, naves }),
    motas = crearMotas(camara, quieto),
    giro = crearGiro(camara, quieto),
    aire = crearAire(mundo, camara, volumen, tapar);

  let mano: EnCadaCuadro | null = null,
    pedido = 0,
    antes = 0,
    ultimo = 0,
    /** The time of what moves by itself, in seconds. For who asked for less motion, it stands still at this one. */
    t = 4,
    vista = -1,
    pintadas: readonly Cosa[] = [],
    brotaba = false,
    creciaDetras = false,
    faltaba = false,
    ocupaba = false,
    /** Some picture is still from another view. */
    viejas = false,
    empezo = false;

  const enFoto = (c: Cosa): boolean => !c.viva && tiempos.quieta(c);
  function pintarCosa(en: Lienzo, c: Cosa): void {
    const edad = tiempos.edad(c.clave);
    if (enFoto(c) && fotos.poner(en, c, R)) {
      if (c.casa && en === ctx) echarHumo(c, edad);
      return;
    }
    volumen.pararse(en, c.n, c.f, c.h, c.escala * tiempos.tamano(c), c.deDia);
    const e = tiempos.estira(c.clave);
    if (e !== 1) {
      f.ux *= e;
      f.uy *= e;
      f.len *= e;
      f.ax /= e;
      f.ay /= e;
      f.fx /= e;
      f.fy /= e;
    }
    c.pintar(volumen, t, edad);
    if (c.casa && en === ctx) echarHumo(c, edad);
  }
  function echarHumo({ casa, n, f, h, escala }: Cosa, edad: number): void {
    if (edad < 1.5) return;
    volumen.pararse(ctx, n, f, h, escala);
    humo(volumen, casa!, t);
  }
  /** What is in sight and does not move, wherever it is. */
  function enVista(): Cosa[] {
    const { atras, delante, tapadas } = orden.mirar();
    return [atras, delante, tapadas[1], tapadas[2], tapadas[3]].flatMap((l) =>
      l.flatMap(({ cosa }) => (cosa && enFoto(cosa) ? [cosa] : [])),
    );
  }

  // --- The ground ---------------------------------------------------------------------------------------
  const encima = {
    sombras(en: Lienzo, escalon: number): void {
      for (const { n, h, nivel, alto, pie, cabeza } of cosas())
        // What floats has none.
        if (nivel === escalon && pie && h >= 0) sombra(en, camara, n, h, alto, pie, cabeza);
    },
    tapado(en: Lienzo, escalon: number): void {
      for (const { cosa } of orden.mirar().tapadas[escalon]) pintarCosa(en, cosa!);
    },
  };
  /** What is behind a hill is in the picture of the ground: when it changes, so does the picture. */
  const algoCreceDetras = (): boolean =>
    orden.mirar().tapadas.some((l, k) => k > 0 && l.some(({ cosa }) => !tiempos.quieta(cosa!)));

  // --- One frame ----------------------------------------------------------------------------------------
  function medir(): boolean {
    const dpr = Math.min(2, devicePixelRatio || 1),
      W = Math.round(escena.clientWidth * dpr),
      H = Math.round(escena.clientHeight * dpr);
    if (!W || !H) return false;
    if (W === cam.W && H === cam.H && dpr === cam.dpr) return true;
    const primera = !cam.W;
    for (const c of [cielo, lienzo, fondo]) {
      c.width = W;
      c.height = H;
    }
    camara.medir(W, H, dpr);
    pintarCielo(cielo.getContext('2d')!, cam);
    if (primera) {
      giro.empezar();
      aire.colgarLuna(camara.desver(LUNA));
      // The first pictures are taken from where the entrance begins, not from where it ends.
      giro.avanzar(0);
    }
    return true;
  }
  function pintarTurno({ cosa, tapada, pintar }: Turno): void {
    if (!cosa) pintar?.();
    else if (!tapada) pintarCosa(ctx, cosa);
    else recorte.pintar(ctx, sitio(cosa), (en) => pintarCosa(en, cosa));
  }
  function sitio(c: Cosa): Sitio {
    if (c.puente) return sitioDe(camara, c.puente);
    const { n, h } = c,
      [x, y, z] = camara.en(n, h),
      [x0, y0, ancho, alto] = caja(camara, c);
    return {
      caja: [x + x0, y + y0, x + x0 + ancho, y + y0 + alto],
      h,
      hondo: z * (R + h),
    };
  }
  function pintar(dt: number): void {
    const { atras, delante } = orden.con(vivas.lista(ctx, t, dt)),
      halo = (h: number, color: string): void => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cam.cx, cam.cy, (R + h) * cam.E, 0, TAU);
        ctx.fill();
      };
    hierba.repartir(t, !quieto());
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cam.W, cam.H);
    halo(78, 'rgba(170, 190, 255, 0.1)');
    halo(34, 'rgba(180, 205, 255, 0.14)');
    aire.pintarLuna(ctx, false);
    aire.nubes(ctx, t, false);
    suelo.deAtras(ctx);
    atras.forEach(pintarTurno);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    hierba.pintar(ctx, 0);
    ctx.drawImage(fondo, 0, 0);
    aire.brillos(ctx, t);
    ctx.beginPath();
    vivas.sombras(ctx);
    ctx.fillStyle = SOMBRA;
    ctx.fill();
    mano?.marca(ctx, t);

    // From the rim to us, the grass of each distance between the things that stand there.
    let capa = 1;
    const hastaLaCapa = (z: number): void => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      while (capa < CAPAS && (capa - 1) / (CAPAS - 1) < z) hierba.pintar(ctx, capa++);
    };
    for (const u of delante) {
      hastaLaCapa(u.orden / R);
      pintarTurno(u);
    }
    hastaLaCapa(2);
    aire.luciernagas(ctx, t);
    mano?.encima(ctx, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    motas.pintar(ctx, dt);
    aire.nubes(ctx, t, true);
    aire.pintarLuna(ctx, true);
  }

  function cuadro(ms: number): void {
    pedido = requestAnimationFrame(cuadro);
    // A page that was asleep goes on from where it was.
    const dt = Math.min(0.05, Math.max(0, (ms - antes) / 1000));
    antes = ms;
    if (!medir()) return;
    // All the pictures at once would stop the page for some tenths of a second: the planet waits for them.
    if (!empezo) {
      tiempos.mirar(cosas(), true);
      if (fotos.renovar(enVista(), true)) return;
      empezo = true;
    }
    tiempos.avanzar(dt);
    if (!quieto()) t += dt;
    mano?.avanza(dt);
    giro.avanzar(dt);
    if (cosas() !== pintadas) tiempos.mirar(cosas(), !pintadas.length);
    const falta = angie.falta(),
      brota = tiempos.brotando() || tiempos.temblando(),
      movida = cam.ver !== vista || cosas() !== pintadas,
      ocupa = !!mano?.ocupada(),
      // The mark of the tool is painted out on the first frame without it.
      cambia = movida || viejas || ocupa !== ocupaba || brota || brotaba || falta !== faltaba;
    // At rest, the wind and the walks need half of the frames. Who asked for less motion needs none.
    if (!cambia && !motas.hay() && !ocupa && (quieto() || ms - ultimo < 30)) return;
    const paso = Math.min(0.06, (ms - ultimo) / 1000);
    ultimo = ms;
    angie.mover(paso);
    naves.mover(t);
    naves.llegan(true);
    tren.mover(paso);
    const eranViejas = viejas;
    if (cambia) viejas = fotos.renovar(enVista());
    // Once more when it has just stopped growing: until then it did not have its last lines.
    const creceDetras = algoCreceDetras();
    if (movida || eranViejas || creceDetras || creciaDetras) suelo.pintar(alFondo, encima);
    creciaDetras = creceDetras;
    vista = cam.ver;
    pintadas = cosas();
    ocupaba = ocupa;
    brotaba = brota;
    pintar(paso);
    // It is asked for while she is painted, and it can be here before the next frame.
    faltaba = angie.falta();
  }
  pedido = requestAnimationFrame((ms) => {
    antes = ultimo = ms - 16;
    cuadro(ms);
  });

  return {
    lienzo,
    /** Whether there is a planet on the screen. */
    empezo: () => empezo,
    camara,
    volumen,
    trazo,
    paisaje,
    cosas,
    giro,
    angie,
    motas,
    tiempos,
    apuntar: crearApuntar(mundo, camara, orden),
    /** Whether the village is past the rim. */
    lejosDeCasa: () => !giro.corre() && cerca(PLAZA) < 0.12,
    enCadaCuadro(m: EnCadaCuadro): void {
      mano = m;
    },
    /** What there is now has always been there: going back is not building. */
    deSiempre(): void {
      tiempos.olvidar();
      tiempos.mirar(cosas(), true);
      naves.llegan(false);
    },
    destruir(): void {
      cancelAnimationFrame(pedido);
      mano = null;
      angie.destruir();
      naves.destruir();
      recorte.destruir();
      fotos.destruir();
      for (const c of [cielo, lienzo, fondo]) {
        c.width = c.height = 0;
        c.remove();
      }
    },
  };
}
