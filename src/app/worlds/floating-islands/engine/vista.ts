/* One frame: the sky, the islands from the back to the front, and on each one what stands and what walks. */
import { computed } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import { salePasado } from '../../../drawings/pincel';
import { crearCamara } from './camara';
import { crearCosas, type Cosa } from './cosas';
import { nivelEn, tapado } from './derivar';
import { alguienALaVista, cascadaALaVista, crearDetras, enColumnas, planoDe } from './detras';
import { conLineas, type Momento } from './dibujar-cosa';
import { crearGente, type Alguien } from './gente';
import { luzFija, type SeVe } from './luz';
import { crearMotas, type Punado } from './motas';
import type { Mundo } from './mundo';
import { crearPintura, type Pintada } from './pintura';
import { alturaDelColgante } from './puentes';
import { dibujarRocas } from './rocas';
import { K, enCampo, islaEn, recorrer } from './suelo';
import { tablero } from './tablero';
import type { Colgante, Lienzo } from './tipos';

export type Vista = ReturnType<typeof crearVista>;
/** What is drawn over everything: the mark of the tool that is in the hand. */
type Encima = (ctx: Lienzo, t: number) => void;

export function crearVista(escena: HTMLElement, mundo: Mundo, alumbrar = luzFija) {
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  const cielo = document.createElement('canvas'),
    lienzo = document.createElement('canvas'),
    ctx = lienzo.getContext('2d')!;
  escena.prepend(cielo, lienzo);
  let reloj = 0,
    vivoHasta = 0,
    ultimo = 0,
    empezo = false,
    dpr = 0,
    res = 0,
    tocada: string | null = null,
    encima: Encima | null = null,
    pedido = 0;
  const despierta = (s: number): void => {
    vivoHasta = Math.max(vivoHasta, reloj + s);
  };

  const camara = crearCamara(),
    { cam, va } = camara;
  const motas = crearMotas(),
    cosas = crearCosas(mundo),
    detras = crearDetras(mundo);
  const luz = alumbrar({ mundo, camara, cosas, ctx, cielo, pintadas: () => pintura.pintadas() }),
    { estampas, fondo } = luz;
  const pintura = crearPintura(
    mundo,
    cosas,
    () => reloj,
    () => empezo,
    () => despierta(0.4),
    luz.pintaSombras,
  );
  const gentio = crearGente(
      mundo,
      () => reloj,
      () => empezo,
    ),
    { gente } = gentio;

  // --- When each thing appeared ---------------------------------------------------------------------
  const nacidos = new Map<string, number>();
  function edadDe(clave: string): number {
    let t = nacidos.get(clave);
    if (t === undefined) nacidos.set(clave, (t = empezo ? reloj : -99));
    return reloj - t;
  }

  // --- What follows from the world, only for drawing ------------------------------------------------
  const corrientes = computed(() => {
    const { suelo, mojado } = mundo.entorno(),
      islas = mundo.islas(),
      r = islas.map(() => new Path2D());
    for (const a of mundo.agua()) {
      let antes = { i: -1, z: 0 };
      if (a.puntos.length > 1)
        for (const q of recorrer(a.puntos, 10)) {
          const i =
            enCampo(suelo.tierra, q.x, q.y) > 0 &&
            enCampo(mojado, q.x, q.y) > 12 &&
            // It is painted 8 lower, and the grass of the edge before it is some 16 high.
            !tapado(suelo, q.x, q.y, 8 + 16)
              ? islaEn(islas, q.x, q.y)
              : -1;
          if (i < 0) {
            antes = { i, z: 0 };
            continue;
          }
          const z = nivelEn(suelo, q.x, q.y),
            sy = q.y * K - z + 8;
          if (antes.i === i && antes.z === z) r[i].lineTo(q.x, sy);
          else r[i].moveTo(q.x, sy);
          antes = { i, z };
        }
    }
    return r;
  });
  /** Each hanging bridge with its two islands. It is drawn after the one that is more to the front. */
  const cuelgan = computed(() => {
    const islas = mundo.islas(),
      r = islas.map((): { p: Colgante; a: number; b: number }[] => []);
    for (const p of mundo.colgantes()) {
      const a = islaEn(islas, p.a.x, p.a.y),
        b = p.muelle ? a : islaEn(islas, p.b.x, p.b.y);
      r[Math.max(a, b)]?.push({ p, a, b });
    }
    return r;
  });
  const caen = computed(() =>
    mundo.islas().map((isla, i) =>
      mundo
        .cascadas()
        .filter((c) => c.isla === i)
        .map((c) => [c, cascadaALaVista(isla, c)] as const),
    ),
  );

  // --- One frame ------------------------------------------------------------------------------------
  function medir(): void {
    const w = escena.clientWidth,
      h = escena.clientHeight,
      d = Math.min(devicePixelRatio || 1, 2),
      t = camara.tamano();
    if (!w || !h || (w === t.w && h === t.h && d === dpr)) return;
    dpr = d;
    for (const c of [cielo, lienzo]) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    camara.medir(w, h);
    fondo.olvidar();
  }
  function cuadro(ms: number): void {
    pedido = requestAnimationFrame(cuadro);
    // Nothing is happening: half of the frames are enough for what sways.
    if (reloj > vivoHasta && ms - ultimo < 30) return;
    const dt = Math.min(0.05, (ms - ultimo) / 1000);
    ultimo = ms;
    reloj += dt;
    medir();
    const { w, h } = camara.tamano();
    if (!w) return;
    const m: Momento = { t: calma.matches ? 0 : reloj, quieto: calma.matches };
    if (camara.avanzar(dt)) despierta(0.2);
    const quiere = Math.min(2.4, Math.round(va.e * dpr * 100) / 100);
    if (quiere !== res && (!empezo || ms - camara.acercada() > 170)) {
      res = quiere;
      estampas.escala(res);
      pintura.escala(res);
    }
    // What changed is painted again, a little in each frame.
    if (pintura.avanzar(empezo ? 9 : 4000, cam.x, cam.y)) despierta(0.1);
    estampas.cuadro(empezo ? 10 : Infinity);
    luz.avanzar(dt, !empezo);
    fondo.dibujar(m.t, dpr);
    gentio.andar(m.quieto ? 0 : dt);
    dibujarMundo(m, dt, w, h);
    if (!empezo) {
      empezo = true;
      vivoHasta = 1;
    }
  }

  function dibujarMundo(m: Momento, dt: number, w: number, h: number): void {
    const e = cam.e * dpr,
      medioW = w / 2 / cam.e,
      medioH = h / 2 / cam.e;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    ctx.setTransform(e, 0, 0, e, (w / 2) * dpr - cam.x * e, (h / 2) * dpr - cam.y * e);
    const seVe: SeVe = (x0, y0, x1, y1) =>
      x1 > cam.x - medioW && x0 < cam.x + medioW && y1 > cam.y - medioH && y0 < cam.y + medioH;
    const islas = pintura.pintadas();
    dibujarRocas(ctx, estampas, mundo.islas(), m.t, seVe, luz.sueltas);
    for (const p of islas) flotar(p, m, dt);
    islas.forEach((p, i) => {
      suelo(p, i, m, seVe);
      for (const c of cuelgan()[i]) colgante(c, m);
      ctx.save();
      ctx.translate(0, p.vaiven.dy);
      encimaDe(cosas()[i], i, m, seVe);
      ctx.restore();
    });
    luz.aire(m.t, seVe);
    if (motas.hay()) {
      motas.dibujar(ctx, dt);
      despierta(0.1);
    }
    if (encima) {
      ctx.save();
      encima(ctx, m.t);
      ctx.restore();
    }
  }

  function flotar({ vaiven: u, isla }: Pintada, { t, quieto }: Momento, dt: number): void {
    u.v += (-u.y * 90 - u.v * 9) * dt;
    u.y += u.v * dt;
    if (Math.abs(u.v) + Math.abs(u.y) > 0.2) despierta(0.1);
    u.dy = u.y + (quieto ? 0 : Math.sin(t * u.ritmo + u.fase) * (isla.area > 4e5 ? 4 : 7));
  }
  function suelo(p: Pintada, i: number, { t }: Momento, seVe: SeVe): void {
    const { dy, nace } = p.vaiven,
      hoja = luz.hoja(p);
    if (!hoja || !seVe(hoja.x, hoja.y + dy - 260, hoja.x + hoja.w, hoja.y + hoja.h + dy + 200))
      return;
    ctx.save();
    ctx.translate(0, dy);
    const u = limitar((reloj - nace) / 0.7, 0, 1);
    if (u < 1) {
      despierta(0.1);
      ctx.translate(0, (1 - u) ** 2 * 70);
      ctx.globalAlpha = u;
    }
    ctx.drawImage(hoja.c, 0, 0, hoja.cw, hoja.ch, hoja.x, hoja.y, hoja.w, hoja.h);
    ctx.strokeStyle = 'rgba(226, 250, 246, .85)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.setLineDash([12, 40]);
    ctx.lineDashOffset = -t * 34;
    ctx.stroke(corrientes()[i]);
    ctx.setLineDash([]);
    const plano = planoDe(ctx, dpr);
    for (const [c, columnas] of caen()[i])
      enColumnas(ctx, plano, columnas, () => luz.cascada(c, t), true);
    ctx.restore();
  }
  const flota = (i: number): number => pintura.pintadas()[i]?.vaiven.dy ?? 0;
  function colgante({ p, a, b }: { p: Colgante; a: number; b: number }, m: Momento): void {
    const da = flota(a),
      db = flota(b),
      u = limitar(edadDe(p.clave) / 0.5, 0.02, 1);
    if (u < 1) despierta(0.1);
    const z = (s: number) =>
      alturaDelColgante(p, s, da, db) +
      (u < 1 ? 60 * (1 - salePasado(u)) * Math.sin(Math.PI * s) : 0);
    tablero(ctx, { x0: p.a.x, y0: p.a.y, x1: p.b.x, y1: p.b.y, z, w: 44, cuerda: true }, () => {
      for (const g of gente) if (g.p === p) persona(g, z(g.s), m);
    });
  }
  function persona(g: Alguien, z: number, { t, quieto }: Momento): void {
    ctx.save();
    ctx.translate(g.x, g.y * K - z);
    gentio.dibujar(g, ctx, t || reloj, quieto, luz.aspecto);
    ctx.restore();
  }
  /** What stands and who walks, one behind the other. */
  function encimaDe(suyas: readonly Cosa[], i: number, m: Momento, seVe: SeVe): void {
    const isla = mundo.islas()[i],
      plano = planoDe(ctx, dpr),
      pasan = gente.filter((g) => g.i === i && !g.p).sort((a, b) => a.y - b.y);
    let k = 0;
    const hasta = (y: number): void => {
      for (; k < pasan.length && pasan[k].y <= y; k++) {
        const g = pasan[k];
        enColumnas(ctx, plano, alguienALaVista(isla, g), () => persona(g, g.z, m));
      }
    };
    for (const o of suyas) {
      hasta(o.y);
      const sy = o.y * K - o.z,
        ancha = o.tipo === 'luces' || o.tipo === 'puente' ? 700 : 200;
      if (!seVe(o.x - ancha, sy - 320 - ancha / 2, o.x + ancha, sy + 60 + ancha / 2)) continue;
      // It is born although a terrace hides all of it.
      const edad = edadDe(o.clave),
        dibujar = () => luz.dibujarCosa(o, edad, tocada === o.clave, m);
      if (enColumnas(ctx, plano, detras(i, o), dibujar, conLineas(o, edad))) despierta(0.1);
    }
    hasta(Infinity);
  }

  pedido = requestAnimationFrame((ms) => {
    ultimo = ms - 16;
    cuadro(ms);
  });

  return {
    lienzo,
    camara,
    estampas,
    gente,
    cosas,
    ahora: () => reloj,
    /** Every frame is drawn for so many seconds from now. */
    despierta,
    flota,
    encima(f: Encima): void {
      encima = f;
    },
    /** What is about to be erased is seen through. */
    marcar(clave: string | null): void {
      tocada = clave;
    },
    renacer(clave: string, t = reloj): void {
      nacidos.set(clave, t);
    },
    soltar(x: number, sy: number, cuantas: number, op: Punado): void {
      motas.soltar(x, sy, calma.matches ? Math.min(cuantas, 3) : cuantas, op);
      despierta(1);
    },
    /** What falls on an island pushes it down; what leaves it, up. */
    golpe(x: number, y: number, f = 60): void {
      const i = islaEn(mundo.islas(), x, y),
        p = pintura.pintadas()[i];
      if (p) p.vaiven.v += f;
      despierta(1.2);
    },
    destruir(): void {
      cancelAnimationFrame(pedido);
      pintura.destruir();
      gentio.destruir();
      luz.destruir();
      encima = null;
      for (const c of [cielo, lienzo]) {
        c.width = c.height = 0;
        c.remove();
      }
    },
  };
}
