/* The hand: it turns what the mouse and the fingers do into strokes of the tool that is chosen. */
import { computed, signal, untracked } from '@angular/core';
import type { Frame } from '../../../kit/frame';
import { NoticeQueue } from '../../../kit/notice-queue';
import { onChange } from '../../../kit/on-change';
import type { MountedWorld } from '../../../kit/world';
import { limitar } from '../../../drawings/azar';
import { AVISOS } from './avisos';
import { escuchar, type Pixel } from './gestos';
import { crearBorrar } from './herramientas/borrar';
import { crearCamino } from './herramientas/camino';
import { crearCasa } from './herramientas/casa';
import {
  NADA,
  type Herramienta,
  type Muestra,
  type Punta,
  type Taller,
} from './herramientas/herramienta';
import { crearPlantar } from './herramientas/plantar';
import { crearTierra } from './herramientas/tierra';
import { P } from './iso';
import type { Mundo } from './mundo';
import { crearNovedades } from './novedades';
import type { Escrito } from './tipos';
import type { Vista } from './vista';

/** How many strokes can be undone. */
const MEMORIA = 200;
/** How far apart, in pixels, the places that a fast hand went through are looked at. */
const CADA = 13;
/** For how long what a finger pointed at is seen after it is up, when nothing came of it. In seconds. */
const SE_QUEDA = 1.5;

/** One stroke, from the finger down to the finger up. */
interface Trazo {
  /** It belongs to the tool that began it, even if another one is chosen before it ends. */
  readonly h: Herramienta;
  readonly cual: string;
  readonly antes: Escrito;
  hizo: boolean;
  ultimo: Pixel;
}

export function crearMano(mundo: Mundo, vista: Vista, frame: Frame): MountedWorld {
  const { lienzo, camara, gente, tiempos, motas } = vista,
    pila = signal<readonly Escrito[]>([]),
    avisos = new NoticeQueue(frame, AVISOS, tiempos.ahora),
    { comparar, sigue } = crearNovedades(mundo, (que) => avisos.add(que)),
    taller: Taller = { mundo, vista, frame };
  const HERRAMIENTAS: Readonly<Record<string, Herramienta | undefined>> = {
    tierra: crearTierra(taller),
    casa: crearCasa(taller),
    camino: crearCamino(taller),
    plantar: crearPlantar(taller),
    borrar: crearBorrar(taller),
  };
  let trazo: Trazo | null = null,
    recorrido: Pixel[] = [],
    /** Where the hand is over the stage, when it is, and whether it is a finger. */
    apunta: Pixel | null = null,
    dedo = false,
    seQueda = 0,
    /** Where the last house was put: nothing is said there until the hand goes somewhere else. */
    callado: Pixel | null = null;
  const punta = ([x, y]: Pixel): Punta => {
    const en = camara.aDibujo(x, y);
    return { en, p: vista.apuntar(...en), dedo };
  };

  // --- Strokes ----------------------------------------------------------------------------------------
  function empezar(q: Pixel): void {
    const cual = untracked(frame.tool),
      h = HERRAMIENTAS[cual];
    if (!h || trazo) return;
    callado = null;
    apunta = q;
    trazo = { h, cual, antes: mundo.foto(), hizo: h.pasa(punta(q)), ultimo: q };
  }
  /** A fast hand sends few points: the way between them is walked too. */
  function caminar(): void {
    const puntos = recorrido;
    recorrido = [];
    if (!trazo) return;
    for (const [x, y] of puntos) {
      const [ax, ay] = trazo.ultimo,
        n = Math.ceil(Math.hypot(x - ax, y - ay) / CADA);
      for (let k = 1; k <= n; k++)
        if (trazo.h.pasa(punta([ax + ((x - ax) * k) / n, ay + ((y - ay) * k) / n])))
          trazo.hizo = true;
      trazo.ultimo = [x, y];
    }
  }
  function terminar(q: Pixel): void {
    caminar();
    if (!trazo) return;
    const { h, antes, cual } = trazo,
      hizo = h.suelta?.(punta(q)) || trazo.hizo;
    trazo = null;
    h.olvida();
    if (hizo) {
      pila.update((p) => [...p.slice(1 - MEMORIA), antes]);
      if (cual === 'casa') callado = q;
    }
    // A finger has no hover: when nothing came of it, why stays a moment.
    seQueda = tiempos.ahora() + (hizo ? 0 : SE_QUEDA);
  }
  function volver(f: Escrito): void {
    mundo.volver(f);
    avisos.forget();
    tiempos.olvidar();
    comparar(true);
  }
  function cancelar(): void {
    const t = trazo;
    gestos.olvidar();
    recorrido = [];
    trazo = null;
    t?.h.olvida();
    if (t?.hizo) volver(t.antes);
    apunta = null;
    frame.hide(true);
  }

  // --- What is seen of the tool -----------------------------------------------------------------------
  function muestra(t: number): Muestra {
    const h = trazo?.h ?? HERRAMIENTAS[untracked(frame.tool)];
    if (dedo && !trazo && tiempos.ahora() > seQueda) apunta = null;
    if (!h || !apunta || gestos.arrastra()) return NADA;
    if (callado && !trazo && Math.hypot(apunta[0] - callado[0], apunta[1] - callado[1]) < 16)
      return NADA;
    callado = null;
    return h.muestra(punta(apunta), t, trazo !== null);
  }
  function rotular({ dicho, encimaDe }: Muestra): void {
    if (!dicho || !apunta) {
      frame.hide(true);
      return;
    }
    const [x, y] = apunta,
      [, techo] = encimaDe === undefined ? apunta : camara.aPantalla([0, encimaDe]);
    frame.show(
      Math.round(limitar(x, 90, camara.cam.W - 90)),
      Math.round(Math.max(60, Math.min(y - (dedo ? 46 : 0), techo + 24))),
      ...dicho,
    );
  }
  const toca = (): boolean => trazo !== null || gestos.arrastra();
  vista.enCadaCuadro({
    avanza() {
      caminar();
      comparar();
      avisos.forget(({ what }) => !sigue(what));
      avisos.advance(!!trazo && trazo.cual !== 'casa');
    },
    conHerramienta: () => !!HERRAMIENTAS[untracked(frame.tool)],
    ocupada: () => toca() || (!!apunta && !!HERRAMIENTAS[untracked(frame.tool)]),
    toca,
    muestra(t) {
      const m = muestra(t);
      rotular(m);
      return { en: apunta && !gestos.arrastra() ? punta(apunta).p : null, marcas: m.marcas };
    },
  });

  // --- The empty hand: it moves the view, and what it touches answers -----------------------------------
  function saludar([x, y]: Pixel): void {
    const { en } = punta([x, y]),
      { angie, alturaEn } = gente,
      z = alturaEn(angie.x, angie.y),
      [ax, ay] = P(angie.x, angie.y, z);
    if (Math.hypot(en[0] - ax, en[1] - ay + 26) < 34) {
      angie.salto = vista.quieto() ? 0 : 1;
      motas.soplar('papel', angie.x, angie.y, z, 12);
      return;
    }
    const o = vista.tocar(...en, () => true);
    if (!o) return;
    tiempos.golpear(o.clave);
    if (o.planta) motas.soplar('hoja', o.x, o.y, o.z + o.dibujo.caja[1] * 0.4, 9);
  }
  const gestos = escuchar(lienzo, {
    mueveLaVista: () => !HERRAMIENTAS[untracked(frame.tool)],
    apuntar(q, esDedo) {
      apunta = q;
      dedo = esDedo;
      if (q && trazo) recorrido.push(q);
    },
    empezar,
    terminar,
    cancelar,
    tocar: saludar,
    arrastrar: camara.arrastrar,
    pellizcar: camara.pellizcar,
    paso: camara.paso,
  });
  const parar = onChange(() => {
    const cual = frame.tool();
    untracked(() => {
      cancelar();
      lienzo.style.cursor = HERRAMIENTAS[cual] ? 'pointer' : 'grab';
    });
  });

  return {
    canUndo: computed(() => pila().length > 0),
    undo() {
      const f = pila().at(-1);
      // While the finger is down, there is nothing finished to undo.
      if (!f || trazo) return;
      pila.update((p) => p.slice(0, -1));
      volver(f);
      frame.hide(true);
    },
    cancel() {
      cancelar();
      frame.choose('mover');
    },
    pan: camara.empujar,
    destroy() {
      gestos.dejar();
      parar();
      vista.destruir();
    },
  };
}
