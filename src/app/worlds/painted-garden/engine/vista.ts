/*
 * One frame, from the back to the front: space, the painted ground, the water that shines, the blades that
 * move, the light, everything that stands with the ones who live here, and what flies. Then the lens.
 */
import { computed } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import { crearBrillos } from './aire/brillos';
import { pintarGuirnaldas } from './aire/guirnaldas';
import { crearHumos } from './aire/humos';
import { crearMariposas } from './aire/mariposas';
import { crearMotas } from './aire/motas';
import { crearCamara } from './camara';
import { crearCosas, type Cosa, type CosaCasa } from './cosas';
import { crearCasas } from './dibujos/casa';
import { cajaDe, crearEstampas } from './estampas';
import { crearCielo } from './luz/cielo';
import { crearLente } from './luz/lente';
import { crearLuz } from './luz/luz';
import { crearNubes } from './luz/nubes';
import type { Mundo } from './mundo';
import { crearPaseo } from './paseo';
import { crearAlDia } from './pasto/al-dia';
import { trazarOrillas } from './pasto/capa-agua';
import { crearHierba } from './pasto/hierba';
import { LADO, X0 } from './pasto/pedazo';
import { crearPintura, type PorPintar } from './pasto/pintura';
import { crearPrado } from './pasto/prado';
import { aireDe, crearOndas, crearPisadas, type Aire } from './pasto/viento';
import { crearVivas } from './pasto/vivas';
import { crearPoner } from './poner';
import { crearRitmo } from './ritmo';
import { CZ, NIVEL, R, en } from './suelo';
import { crearSurgir } from './surgir';
import { crearTiempos } from './tiempos';
import type { Caja, Lienzo } from './tipos';
import { crearVida } from './vida';

/** What the hand does in each frame. */
export interface EnCadaCuadro {
  /** Before anything is painted. */
  avanza(): void;
  /** Over the ground, under everything that stands. */
  marca(ctx: Lienzo, t: number): void;
  /** Over everything. */
  pinta(ctx: Lienzo, t: number): void;
}
/** The least time between two frames: with the hand on it, at rest, and in a still world. */
const CON_PRISA_MS = 6,
  EN_REPOSO_MS = 30,
  QUIETO_MS = 90;
/** What leans, what is bigger than its picture and the smoke of a chimney come out of its room by less than this. */
const AIRE = 90;
/** The shadows of what grows are painted this often. */
const LUZ_MS = 42;
/** How sharp it is when the computer cannot do more. */
const BORROSO = 1 / 3;

export type Vista = ReturnType<typeof crearVista>;
export function crearVista(escena: HTMLElement, mundo: Mundo) {
  const calma = matchMedia('(prefers-reduced-motion: reduce)'),
    quieto = (): boolean => calma.matches;
  const lienzo = document.createElement('canvas'),
    ctx = lienzo.getContext('2d', { alpha: false })!,
    lente = crearLente(lienzo),
    camara = crearCamara(),
    ritmo = crearRitmo(),
    { cam } = camara,
    cielo = crearCielo();
  escena.append(lienzo, ...lente.capas);

  let dpr = 0;
  function medir(): void {
    const W = escena.clientWidth || 1,
      H = escena.clientHeight || 1,
      suyo = Math.min(devicePixelRatio || 1, 2),
      ahora = ritmo.nivel() > 1 ? suyo * BORROSO : suyo;
    if (W === cam.W && H === cam.H && ahora === dpr) return;
    dpr = ahora;
    lienzo.width = Math.round(W * dpr);
    lienzo.height = Math.round(H * dpr);
    lente.medir(dpr);
    camara.medir(W, H, suyo);
    cielo.olvidar();
    apurar();
  }
  /** Until when every frame is drawn. */
  let prisa = 0;
  function apurar(ms = 260): void {
    prisa = Math.max(prisa, performance.now() + ms);
  }
  medir();

  // --- Everything that is drawn -----------------------------------------------------------------------
  const prado = crearPrado(),
    pintura = crearPintura(limitar(cam.z * dpr * 1.1, 1.3, 1.6), prado),
    alDia = crearAlDia(pintura),
    pisadas = crearPisadas(),
    ondas = crearOndas(),
    vivas = crearVivas(prado, pintura.pinceles, pisadas, ondas),
    hierba = crearHierba(vivas, pisadas, ondas);
  const tiempos = crearTiempos(),
    casas = crearCasas(),
    estampas = crearEstampas(limitar(cam.z * dpr * 1.25, 1.25, 2), casas),
    ponerCosa = crearPoner(estampas, casas, tiempos),
    luz = crearLuz(),
    nubes = crearNubes(),
    motas = crearMotas(quieto),
    mariposas = crearMariposas(),
    brillos = crearBrillos(mundo),
    humos = crearHumos(casas);
  const paseo = crearPaseo(mundo),
    vida = crearVida(mundo, paseo, prado, { estampas, tiempos, motas, pisadas, vivas }),
    { angie, naves } = vida,
    cosas = crearCosas(mundo),
    surgir = crearSurgir(cosas, tiempos, casas, motas, angie, quieto);
  const orillas = computed(() => trazarOrillas(mundo.agua())),
    porPintar = computed((): PorPintar => ({
      z: mundo.terreno(),
      ...mundo.pasto(),
      orillas: orillas(),
      lineas: mundo.lineas(),
      plazas: mundo.plazas(),
      peldanos: mundo.escalones(),
      losas: mundo.losas(),
    }));

  let mano: EnCadaCuadro | null = null,
    pedido = 0,
    ultimo = 0,
    /** The hand is pulling the ground: it is painted as a sketch. */
    tirando = false,
    faltaLuz = true,
    luzEn = -Infinity,
    /** The light has already let the ground go first. */
    cedio = false,
    visibles: readonly Cosa[] = [];

  // --- One frame --------------------------------------------------------------------------------------
  function cuadro(ms: number): void {
    pedido = requestAnimationFrame(cuadro);
    ritmo.contar(ms);
    const conPrisa = ms < prisa,
      minimo = conPrisa ? CON_PRISA_MS : quieto() ? QUIETO_MS : EN_REPOSO_MS;
    if (ms - ultimo < minimo) return;
    const pasaron = (ms - ultimo) / 1000,
      dt = Math.min(0.05, pasaron);
    ultimo = ms;
    tiempos.avanzar(pasaron);
    medir();
    mano?.avanza();
    if (camara.avanzar(dt, quieto())) apurar();
    const vista = camara.vista(),
      aire = aireDe(tiempos.ahora(), quieto());
    if (alDia.poner(porPintar(), vista, tirando, ms)) apurar(60);
    vivir(dt, aire);
    iluminar(ms);
    pintarSuelo(vista, aire, conPrisa, ms);
    pintarLoQueSeLevanta(vista, aire);
    pintarElAire(vista, aire);
    lente.pintar(dt);
  }
  function vivir(dt: number, aire: Aire): void {
    estampas.avanzar();
    if (surgir.mirar()) faltaLuz = true;
    if (tiempos.brotando() || tiempos.sacudiendo() || surgir.hay() || motas.hay()) apurar(60);
    vida.vivir(dt, quieto());
    motas.avanzar(dt, aire.t);
    if (!quieto()) mariposas.avanzar(dt, aire.t);
    ondas.avanzar(dt);
    pisadas.levantar(dt);
    caenPetalos(dt, aire);
  }
  function caenPetalos(dt: number, aire: Aire): void {
    if (quieto() || Math.random() > dt * 5) return;
    const cerezos = visibles.filter((o) => o.tipo === 'planta' && o.que === 'cerezo'),
      o = cerezos[Math.floor(Math.random() * cerezos.length)];
    if (o && (aire.sopla(o.x, o.y) > 0.12 || Math.random() < 0.3)) motas.petalo(o.x, o.sy);
  }
  function iluminar(ms: number): void {
    faltaLuz ||= tiempos.brotando();
    if (!faltaLuz || ms - luzEn < LUZ_MS) return;
    // It goes in the frame after the one of the ground: together they do not fit. The first time it cannot wait.
    if (alDia.pinto() && !cedio && luzEn > 0) {
      cedio = true;
      return;
    }
    cedio = false;
    luz.mirar(surgir.lista(), mundo.terreno(), ({ clave, tipo }) =>
      tipo === 'casa' ? 1 : tiempos.crece(clave),
    );
    luzEn = ms;
    faltaLuz = false;
  }

  function enUnidades(): void {
    const k = cam.z * dpr;
    ctx.setTransform(k, 0, 0, k, lienzo.width / 2 - cam.x * k, lienzo.height / 2 - cam.y * k);
  }
  function pintarSuelo(vista: Caja, aire: Aire, conPrisa: boolean, ms: number): void {
    const [x0, y0, x1, y1] = vista,
      seVeElBorde = [x0, x1].some((x) => [y0, y1].some((y) => Math.hypot(x, y) > R - 30));
    if (seVeElBorde) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      cielo.pintar(ctx, cam, dpr);
      enUnidades();
      cielo.pintarAire(ctx);
    }
    enUnidades();
    const a = Math.max(X0, x0),
      b = Math.max(X0, y0),
      w = Math.min(X0 + LADO, x1) - a,
      h = Math.min(X0 + LADO, y1) - b,
      { S, tela } = pintura;
    if (w > 0 && h > 0) ctx.drawImage(tela, (a - X0) * S, (b - X0) * S, w * S, h * S, a, b, w, h);
    brillos.pintar(ctx, vista, aire.t);
    motas.pintarAros(ctx);
    const sinViento = quieto() || ritmo.nivel() > 0,
      brisa = aireDe(aire.t, sinViento);
    if (!sinViento || pisadas.hay() || ondas.hay())
      hierba.pintar(ctx, vista, cam.z * dpr, cam.z, brisa, conPrisa, ms);
    luz.pintar(ctx);
    nubes.sombras(ctx, vista, aire.t);
    ctx.save();
    mano?.marca(ctx, aire.t);
    ctx.restore();
  }

  /** The ones who live here walk between the things: they go in the same order. */
  function pintarLoQueSeLevanta([x0, y0, x1, y1]: Caja, aire: Aire): void {
    visibles = surgir.lista().filter((o) => {
      const [a, b, c, d] = cajaDe(o);
      return (
        o.x + c > x0 - AIRE && o.x + a < x1 + AIRE && o.sy + d > y0 - AIRE && o.sy + b < y1 + AIRE
      );
    });
    const deLasCosas = visibles.map((o) => ({
      orden: o.orden,
      dibujar(en: Lienzo): void {
        en.translate(o.x, o.sy);
        ponerCosa(en, o, aire);
      },
    }));
    vida.sombras(ctx);
    for (const { dibujar } of [...deLasCosas, ...vida.todos()].sort((p, q) => p.orden - q.orden)) {
      ctx.save();
      dibujar(ctx);
      ctx.restore();
    }
    for (const { o, va } of surgir.idas()) {
      ctx.save();
      ctx.translate(o.x, o.sy);
      ctx.globalAlpha = 1 - va;
      ctx.scale(1 + va * 0.12, 1 - va);
      ponerCosa(ctx, o, aire);
      ctx.restore();
    }
  }
  function pintarElAire(vista: Caja, aire: Aire): void {
    const { t } = aire,
      entera = (clave: string): boolean => tiempos.edad(clave) === Infinity;
    pintarGuirnaldas(ctx, mundo.guirnaldas(), surgir.porClave(), entera, vista, t);
    if (!quieto())
      for (const o of visibles)
        if (o.tipo === 'casa' && entera(o.clave)) humos.pintar(ctx, o satisfies CosaCasa, t);
    motas.pintar(ctx);
    if (!quieto()) mariposas.pintar(ctx, vista, t);
    ctx.save();
    mano?.pinta(ctx, t);
    ctx.restore();
    nubes.pintar(ctx, t, camara.aumento());
  }
  pedido = requestAnimationFrame(cuadro);

  return {
    lienzo,
    camara,
    lente,
    estampas,
    tiempos,
    motas,
    pisadas,
    ondas,
    angie,
    naves,
    paseo,
    apurar,
    cosas,
    /** Where a place of the ground is seen. On the water, its surface. */
    seVe: (x: number, y: number): number => y - Math.max(NIVEL, en(mundo.terreno(), x, y)) * CZ,
    tirar(si: boolean): void {
      tirando = si;
      apurar();
    },
    enCadaCuadro(m: EnCadaCuadro): void {
      mano = m;
    },
    destruir(): void {
      cancelAnimationFrame(pedido);
      mano = null;
      for (const c of [pintura, hierba, estampas, luz, nubes, humos, vida, lente]) c.destruir();
      cielo.olvidar();
      for (const c of [lienzo, ...lente.capas]) {
        c.width = c.height = 0;
        c.remove();
      }
    },
  };
}
