/* The hand: it turns what the pointer does into opening a house, taking a piece, and writing. */
import { type Signal, computed, untracked } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import type { Frame } from '../../../kit/frame';
import { onChange } from '../../../kit/on-change';
import type { MountedWorld } from '../../../kit/world';
import { TEXTS } from '../texts';
import { enLaCasa, lugarDe } from './alcance';
import { esLuz } from './catalogo';
import type { Muestra } from './en-mano';
import { crearGestos } from './gestos';
import { ABRIENDO, ADENTRO, AFUERA, type NombreDeHerramienta } from './herramientas';
import { crearHistoria } from './historia';
import { type EnMano, mover, poner, quitar, sigueIgual, tomar, tomarNueva } from './llevar';
import type { Hogar, Mundo } from './mundo';
import { crearDesdeAfuera } from './novedades';
import { achicar, construir, derriboEn, obraEn } from './obras';
import { type Con, bajoLaMano, sePuedeTomar, senalar } from './senalar';
import type { Cosa, Punto, Tipo } from './tipos';
import type { Vista } from './vista';

const POLVO = '#e8d3b0',
  DESTELLO = '#ffe39a';

export function crearMano(mundo: Mundo, vista: Vista, frame: Frame): MountedWorld {
  const { lienzo, mirada } = vista,
    oido = new AbortController(),
    historia = crearHistoria(mundo, vista, frame),
    { avisos, escribir } = historia,
    seEnciende = crearDesdeAfuera(mundo);
  let enMano: EnMano | null = null;

  /** The open house, once it is open. */
  const hogar = (): Hogar | null => (untracked(mirada.lista) ? mundo.hogar(untracked(mirada.abierta)!) : null); // prettier-ignore
  const enSuDibujo = (h: Hogar, [x, y]: Punto): Punto => vista.aLaCasa(h.id, x, y);
  const con = (): Con =>
    untracked(() => {
      const cual = frame.tool() as NombreDeHerramienta;
      return { cual, nueva: frame.variant(cual) as Tipo | '', z: mirada.cam().z };
    });
  const soltarElegida = (): void => {
    if (untracked(() => frame.variant('mueble'))) frame.chooseVariant('mueble', '');
  };

  function deshacer(): void {
    if (!untracked(historia.hay)) return;
    abandonar();
    historia.volver();
    const abierta = untracked(mirada.abierta);
    if (abierta) vista.golpear(abierta, 0.25);
  }

  // --- A piece in the hand ----------------------------------------------------------------------------
  function llevar(h: Hogar, m: EnMano): void {
    enMano = m;
    const { q, no, en } = m.va,
      ultimo = gestos.ultimo();
    mostrar({ lleva: m.va });
    if (en) return rotular(ultimo, TEXTS.no.fuera);
    if (!no && !m.nueva) return callar();
    // Over the piece, so that neither the hand nor the piece cover it.
    const r = lugarDe(q),
      [, y] = vista.aLaPantalla(h.id, r.x, r.y);
    rotular([ultimo[0], y], no ? TEXTS.no[no] : TEXTS.things[q.tipo], !!no);
  }
  function dejar(): void {
    const m = enMano;
    if (!m) return;
    const { q, no } = m.va;
    enMano = null;
    mostrar({});
    // Why not is still read for a moment. While it was on its way, being out was no mistake.
    if (no === 'fuera') rotular(gestos.ultimo(), TEXTS.no.fuera, true);
    if (no) callar(false);
    else callar();
    // What was refused can be tried again: only what came out of the drawer goes back to it.
    if (m.delCajon || !no) soltarElegida();
    if (no || sigueIgual(m)) {
      if (!m.nueva) vista.caer(m.m);
      return;
    }
    escribir(() => {
      if (m.nueva) mundo.estrenar();
      poner(mundo, q);
    });
    vista.caer(q);
    soplar(q, esLuz(q) ? DESTELLO : POLVO);
  }
  function abandonar(): void {
    if (enMano?.delCajon) soltarElegida();
    enMano = null;
    gestos.olvidar();
    mostrar({});
    callar(true);
  }
  function soplar(m: Cosa, color: string, cuantas?: number): void {
    const r = lugarDe(m);
    vista.soplar(m.casa, { ...r, y: r.y + r.h }, color, cuantas);
  }

  // --- What it shows ----------------------------------------------------------------------------------
  function mostrar(que: Partial<Muestra>): void {
    vista.mostrar({ obras: !!hogar() && con().cual === 'cuarto', ...que });
  }
  function rotular([x, y]: Punto, texto: string, mal = false): void {
    const { w } = mirada.pantalla;
    frame.show(limitar(x, 90, w - 90), Math.max(y - (gestos.esDedo() ? 30 : 0), 60), texto, mal);
  }
  function callar(yaMismo = !gestos.esDedo()): void {
    frame.hide(yaMismo);
  }
  function mirar(yaMismo?: boolean): void {
    const h = hogar(),
      puntero = gestos.hay() || mirada.moviendo() ? null : gestos.puntero();
    if (puntero && h) {
      const { cursor, que, rotulo } = senalar(mundo, h, enSuDibujo(h, puntero), con());
      lienzo.style.cursor = cursor;
      mostrar(que);
      if (rotulo) return rotular(puntero, ...rotulo);
    } else {
      const casa = puntero && vista.casaEn(...puntero);
      lienzo.style.cursor = !puntero ? 'default' : casa ? 'pointer' : 'grab';
      mostrar({ casa });
    }
    callar(yaMismo);
  }

  // --- A tap ------------------------------------------------------------------------------------------
  function tocar(q: Punto): void {
    const h = hogar();
    if (!h) {
      const casa = vista.casaEn(...q);
      if (casa) mirada.abrir(casa);
      return;
    }
    const p = enSuDibujo(h, q),
      { cual } = con(),
      borra = cual === 'borrar',
      m = borra && enLaCasa(h.casa(), ...p) && bajoLaMano(h, p, con());
    if (m) {
      soplar(m, POLVO, 14);
      escribir(() => quitar(mundo, m));
      return callar();
    }
    const obra = cual === 'cuarto' ? obraEn(h, ...p) : borra ? derriboEn(h, ...p) : null;
    if (obra?.no) {
      rotular(q, TEXTS.no[obra.no], true);
      return callar(false);
    }
    if (obra) escribir(() => (borra ? achicar : construir)(mundo, h.casa(), obra.que));
    else if (!enLaCasa(h.casa(), ...p)) mirada.cerrar();
    callar();
  }

  const gestos = crearGestos(
    vista,
    {
      hogar,
      agarrable(h, q) {
        const p = enSuDibujo(h, q),
          m = enLaCasa(h.casa(), ...p) && bajoLaMano(h, p, con());
        return m && sePuedeTomar(m, con()) ? m : null;
      },
      sacar(h, q, delCajon) {
        const { cual, nueva } = con(),
          p = enSuDibujo(h, q);
        // Only the furniture is in a drawer. A pointer that arrives pressed with a lamp comes from somewhere else.
        if (!nueva || (delCajon ? cual !== 'mueble' : !enLaCasa(h.casa(), ...p))) return false;
        llevar(h, tomarNueva(mundo, h, nueva, p, vista.ahora(), delCajon));
        return true;
      },
      tomar(h, m, desde) {
        llevar(h, tomar(h, m, enSuDibujo(h, desde), vista.ahora()));
      },
      llevar(h, q) {
        if (enMano) llevar(h, mover(enMano, h, enSuDibujo(h, q), gestos.tapado()));
      },
      dejar,
      tocar,
      abandonar,
      mirar,
      esconder() {
        mostrar({});
        callar();
      },
    },
    oido.signal,
  );

  let donde = AFUERA,
    antes = frame.tool();
  const dejarDeOir = onChange(() => {
    const ahora = mirada.lista() ? ADENTRO : mirada.abierta() ? ABRIENDO : AFUERA;
    frame.offer(ahora);
    // Another tool, or another piece: what is under the mouse means something else now.
    const cual = frame.tool();
    frame.variant(cual);
    untracked(() => {
      if (ahora !== donde) {
        // What was going to be told is about what is not seen anymore, and what was chosen, for another house.
        avisos.forget();
        soltarElegida();
      }
      // Why not, with the tool of before. With the same one, it was just let go, and nobody has read it yet.
      if (cual !== antes || ahora !== donde) callar(true);
      [donde, antes] = [ahora, cual];
      if (!gestos.hay()) mirar(false);
    });
  });
  vista.alCerrar((id) => {
    if (seEnciende(id)) avisos.add('afuera');
  });
  let vistaDesde = mirada.cam();
  vista.enCadaCuadro(() => {
    avisos.advance(!!enMano || !!mirada.moviendo());
    // The view can move under a hand that is still, with the arrow keys: something else is under it now.
    const { x, y, z } = vistaDesde,
      h = hogar();
    vistaDesde = mirada.cam();
    if (!h || (x === vistaDesde.x && y === vistaDesde.y && z === vistaDesde.z)) return;
    if (enMano) llevar(h, mover(enMano, h, enSuDibujo(h, gestos.ultimo()), gestos.tapado()));
    else if (!gestos.hay()) mirar();
  });

  const nombre: Signal<string | null> = computed(() => (mirada.abierta() ? TEXTS.close : null));
  function cerrar(): void {
    abandonar();
    mirada.cerrar();
  }
  return {
    canUndo: historia.hay,
    undo: deshacer,
    cancel(): void {
      const { cual, nueva } = con();
      if (!enMano && !(cual === 'mueble' && nueva)) return cerrar();
      abandonar();
      soltarElegida();
    },
    pan(dx, dy): void {
      if (untracked(mirada.abierta)) mirada.correr(dx, dy, false);
      else if (dx) mirada.pasar(Math.sign(dx));
    },
    ways: mirada.salidas,
    exit: { name: nombre, leave: cerrar },
    destroy(): void {
      oido.abort();
      dejarDeOir();
      vista.destruir();
    },
  };
}
