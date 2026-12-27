/*
 * One frame. Two layers: what is still, and over it what moves. From outside, the sky and the ground are still;
 * with a house open, everything that is outside is.
 */
import { limitar } from '../../../drawings/azar';
import { fotoDelCielo } from './afuera/cielo';
import { R, SITIOS, type SeVe, enElPlaneta, pararse } from './afuera/planeta';
import { pintarSombraDelPlaneta } from './afuera/suelo';
import { type Momento, crearAfuera } from './afuera/pintar';
import { enLaCasa } from './alcance';
import { camaraAfuera } from './camara';
import { G, PLINTO, mitadDe, xDeLaPuerta } from './casa';
import { crearDibujoDeCasas } from './dibujar-casa';
import { type Muestra, NADA } from './en-mano';
import { crearMirada } from './mirada';
import type { Mundo } from './mundo';
import { crearPintadas } from './pintadas';
import type { Lienzo, NombreDeCasa, Punto } from './tipos';
import { forma } from './trazos';

export type Vista = ReturnType<typeof crearVista>;
/** How dark the outside is behind an open house. */
const PENUMBRA = 0.56;
/** Around something that stands on the planet, for it to be still seen: to the sides, over it and under it. */
const AIRE = { lados: 260, arriba: 480, abajo: 60 };
/** With nothing moving but the wind, half of the frames are enough. In milliseconds. */
const EN_REPOSO = 30;

export function crearVista(escena: HTMLElement, mundo: Mundo) {
  const calma = matchMedia('(prefers-reduced-motion: reduce)'),
    quieto = (): boolean => calma.matches;
  const capas = [0, 1].map(() => document.createElement('canvas')),
    [fondo, frente] = capas.map((c) => c.getContext('2d')!),
    lienzo = capas[1];
  escena.prepend(...capas);
  let reloj = 0,
    dpr = 0,
    antes = 0,
    pedido = 0,
    cielo: ImageBitmap | null = null,
    /** What the layer of behind was painted with. */
    pintado = '',
    muestra: Muestra = NADA,
    enCadaCuadro: (() => void) | null = null,
    alCerrar: ((id: NombreDeCasa) => void) | null = null;

  const mirada = crearMirada(mundo, {
      golpe(id, fuerza) {
        casas.golpear(id, fuerza);
        if (fuerza === 1) casas.motas.alCerrar(id, mitadDe(mundo.hogar(id).casa()) + G);
      },
      cerro: (id) => alCerrar?.(id),
    }),
    { pantalla } = mirada;
  // In a corner of the layer that is going to be cleared right after.
  const estrenar = (img: HTMLCanvasElement): void => frente.drawImage(img, 0, 0, 2, 2);
  const pintadas = crearPintadas(mundo, pantalla, () => dpr, estrenar),
    casas = crearDibujoDeCasas(mundo, pintadas, () => reloj, quieto),
    afuera = crearAfuera();

  // --- From the screen to the houses, and back --------------------------------------------------------
  /** From a point of the planet to the picture of a house. */
  function aLaCasa(id: NombreDeCasa, x: number, y: number): Punto {
    const [a, b] = mirada.enElPlano(x, y),
      { giro, baja } = SITIOS[id],
      g = mirada.cam().g - giro,
      c = Math.cos(g),
      s = Math.sin(g);
    return [a * c - b * s, a * s + b * c + R - baja];
  }
  /** From the farthest one to the nearest, that covers the others. */
  const deLejos = [...mundo.hogares].sort((a, b) => SITIOS[a.id].baja - SITIOS[b.id].baja);
  const casaEn = (x: number, y: number): NombreDeCasa | null =>
    deLejos.findLast(({ id, casa }) => enLaCasa(casa(), ...aLaCasa(id, x, y)))?.id ?? null;

  // --- One frame --------------------------------------------------------------------------------------
  function medir(): boolean {
    const w = escena.clientWidth,
      h = escena.clientHeight,
      d = Math.min(2, devicePixelRatio || 1);
    if (!w || !h) return false;
    if (w === pantalla.w && h === pantalla.h && d === dpr) return true;
    dpr = d;
    for (const c of capas) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    cielo?.close();
    cielo = fotoDelCielo(w, h, Math.min(dpr, 1.5));
    pintado = '';
    mirada.medir(w, h);
    pintadas.otraPantalla();
    return true;
  }
  /** Draws with the planet in its place. */
  function conCamara(ctx: Lienzo, dibujar: () => void): void {
    const { g, x, y, z } = mirada.cam(),
      e = dpr * z;
    ctx.save();
    ctx.setTransform(e, 0, 0, e, (dpr * pantalla.w) / 2 - e * x, (dpr * pantalla.h) / 2 - e * y);
    ctx.rotate(-g);
    dibujar();
    ctx.restore();
  }
  function enLaPantalla(): SeVe {
    const { g, x, y, z } = mirada.cam(),
      mw = pantalla.w / 2 / z + AIRE.lados,
      mh = pantalla.h / 2 / z;
    return ({ giro, baja }) => {
      const [a, b] = enElPlaneta(giro - g, baja);
      return Math.abs(a - x) < mw && b > y - mh - AIRE.abajo && b < y + mh + AIRE.arriba;
    };
  }
  function entero(ctx: Lienzo, color: string | null): void {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!color) return ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  }

  /** The sky and the ground. */
  function pintarFondo(): void {
    entero(fondo, null);
    if (cielo) fondo.drawImage(cielo, 0, 0, lienzo.width, lienzo.height);
    conCamara(fondo, () => afuera.fondo(fondo, mundo.casas()));
  }
  /** Everything that is outside, but the house that is open. */
  function pintarAfuera(ctx: Lienzo, m: Momento): void {
    const activa = mirada.activa(),
      q = mirada.cam().z * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    afuera.obras.naves(ctx, m.t, pantalla.w, pantalla.h);
    conCamara(ctx, () => {
      afuera.detras(ctx, m);
      for (const { id } of deLejos) if (id !== activa) casas.dibujar(ctx, id, m.t, q, null);
      afuera.obras.enElSuelo(ctx, 'remache', m.seVe);
      pintarSombraDelPlaneta(ctx);
      if (!activa) afuera.alPie(ctx, m);
      afuera.delante(ctx, m);
    });
    if (!activa) return;
    entero(ctx, `rgba(15,11,46,${PENUMBRA * mirada.partes().cam})`);
    conCamara(ctx, () => {
      pararse(ctx, SITIOS[activa]);
      alumbrarElPasto(ctx, mitadDe(mundo.hogar(activa).casa()), mirada.partes().muro);
    });
  }
  function dibujarActiva(id: NombreDeCasa, m: Momento): void {
    const cam = mirada.cam(),
      partes = mirada.partes();
    conCamara(frente, () => {
      const borde = cam.x - (pantalla.w / 2 - 10) / cam.z;
      casas.dibujar(frente, id, m.t, cam.z * dpr, { partes, cam, borde, muestra });
    });
    if (partes.cam > 0.33) return;
    // The plants at its door go away as the camera comes closer.
    conCamara(frente, () => {
      frente.globalAlpha = 1 - partes.cam * 3;
      afuera.alPie(frente, m);
    });
  }

  function cuadro(ms: number): void {
    pedido = requestAnimationFrame(cuadro);
    if (!medir()) return;
    const dt = Math.min(0.05, (ms - antes) / 1000);
    enCadaCuadro?.();
    const enReposo =
      mirada.quieta() && !muestra.lleva && !mirada.moviendo() && !casas.seMueven() && !!pintado;
    if (enReposo && ms - antes < EN_REPOSO) return;
    antes = ms;
    reloj += dt;
    const t = quieto() ? 2 : reloj;
    mirada.avanzar(dt, quieto());
    const activa = mirada.activa(),
      quieta = mirada.quieta(),
      enLaMano = muestra.lleva?.q.id ?? null;
    pintadas.avanzar(activa, enLaMano, mirada.zoom(), quieta, reloj);
    casas.avanzar(t, dt, enLaMano);

    const m: Momento = { t, q: camaraAfuera(mundo.casas(), 0, pantalla).z * dpr, seVe: enLaPantalla() }, // prettier-ignore
      { g, x, y, z } = mirada.cam(),
      // With the house open and the camera still, the outside is a picture.
      deFoto = !!activa && quieta;
    const clave = [g, x, y, z, ...mundo.casas().map((c) => c.cols), deFoto && [activa, afuera.obras.listas(), pintadas.versionSin(activa)]].join(); // prettier-ignore
    if (pintado !== clave) {
      pintarFondo();
      if (deFoto) pintarAfuera(fondo, m);
      pintado = clave;
    }
    entero(frente, null);
    if (!deFoto) pintarAfuera(frente, m);
    if (activa) dibujarActiva(activa, m);
    // Until somebody opens one, the door of the middle asks for it.
    const invita = activa ? null : (muestra.casa ?? (mirada.entro() ? null : 'gema'));
    if (invita)
      conCamara(frente, () => {
        pararse(frente, SITIOS[invita]);
        invitar(frente, xDeLaPuerta(mundo.hogar(invita).casa()), t);
      });
  }
  pedido = requestAnimationFrame((ms) => {
    antes = ms - 16;
    cuadro(ms);
  });

  return {
    lienzo,
    mirada,
    quieto,
    ahora: () => reloj,
    aLaCasa,
    casaEn,
    /** To the screen, from the picture of the house that is open. */
    aLaPantalla(id: NombreDeCasa, x: number, y: number): Punto {
      const { x: cx, y: cy, z } = mirada.cam();
      return [(x - cx) * z + pantalla.w / 2, (y + SITIOS[id].baja - R - cy) * z + pantalla.h / 2];
    },
    vecino: (id: NombreDeCasa) => casas.vecino(id),
    caer: casas.mano.caer,
    soplar: casas.motas.soplar,
    golpear: casas.golpear,
    muestra: () => muestra,
    /** What the hand shows from now on. What is not said is nothing. */
    mostrar(que: Partial<Muestra>): void {
      muestra = { ...NADA, ...que };
    },
    enCadaCuadro(f: () => void): void {
      enCadaCuadro = f;
    },
    alCerrar(f: (id: NombreDeCasa) => void): void {
      alCerrar = f;
    },
    destruir(): void {
      cancelAnimationFrame(pedido);
      enCadaCuadro = alCerrar = null;
      cielo?.close();
      pintadas.soltar();
      casas.soltar();
      afuera.soltar();
      for (const c of capas) {
        c.width = c.height = 0;
        c.remove();
      }
    },
  };
}

/** The light of the rooms comes out over the grass. */
function alumbrarElPasto(ctx: Lienzo, m: number, muro: number): void {
  const a = limitar(muro * 1.5, 0, 1),
    g = ctx.createLinearGradient(0, 0, 0, 230);
  g.addColorStop(0, `rgba(255,180,104,${0.34 * a})`);
  g.addColorStop(0.45, `rgba(255,160,96,${0.12 * a})`);
  g.addColorStop(1, 'rgba(255,160,100,0)');
  ctx.beginPath();
  for (const [x, y] of [
    [-m, 4],
    [m, 4],
    [m + 170, 230],
    [-m - 90, 230],
  ])
    ctx.lineTo(x, y);
  ctx.fillStyle = g;
  ctx.fill();
}
/** An arrow over a door. */
function invitar(ctx: Lienzo, x: number, t: number): void {
  const y = -PLINTO - 158 + Math.sin(t * 5) * 5;
  forma(ctx, '#ffd99a', 3.6, [x - 17, y - 14], [x + 17, y - 14], [x, y + 9]);
}
