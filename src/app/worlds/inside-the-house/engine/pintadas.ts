/*
 * The pictures of each house: its rooms, in two layers, and its front. They are only painted again when what they
 * show changed, a bit in each frame, and the old one fades into the new one.
 */
import { limitar } from '../../../drawings/azar';
import { type Pantalla, camaraAfuera, encuadre } from './camara';
import { cajaDe } from './casa';
import {
  type Capas,
  type Vacia,
  achicar,
  crearVacia,
  pintarAdentro,
  soltarCapas,
  soltarVacia,
} from './cuarto/pintar';
import {
  type Fachada,
  cambiarLasLuces,
  hojasDe,
  pintarFachada,
  soltarFachada,
} from './fachada/abrir';
import type { Hogar, Mundo } from './mundo';
import type { Casa, Cosa, Lienzo, NombreDeCasa } from './tipos';

/** Not sharper than this, nor bigger, however close they are seen. */
const NITIDEZ_TOPE = 3.2,
  ANCHO_TOPE = 4000,
  /** It is not worth painting again for less than this. */
  SE_NOTA = 1.2;
/** In seconds. The new picture waits an instant: what was let go is still falling. */
const FUNDE = 0.24,
  ESPERA = 0.1;
/** How many milliseconds of a frame can go to painting, and how late a picture can be, in seconds. */
const UN_RATO = 5,
  TARDE = 0.3;

/** What the pictures of the rooms were painted with. */
interface Con {
  readonly casa: Casa;
  readonly cosas: readonly Cosa[];
  readonly sin: number | null;
  readonly q: number;
}
export interface DeUnaCasa {
  readonly hogar: Hogar;
  capas: Capas | null;
  con: Con | null;
  viejas: Capas | null;
  /** When the new ones began to be seen. */
  desde: number;
  /** The ones that are not finished. */
  nuevas: { readonly con: Con; readonly pasos: Generator<void, Capas>; readonly desde: number } | null; // prettier-ignore
  vacia: Vacia | null;
  /** Since when what is seen is not what there is. */
  atrasada: number | null;
  /** The front, to be seen from far and from near. */
  lejos: Fachada | null;
  cerca: Fachada | null;
  frente: Casa | null;
  /** The screen has another size: it is still right, but not as sharp as it can be. */
  deOtraPantalla: boolean;
  /** How many times something of it was painted. */
  veces: number;
}
export type Pintadas = ReturnType<typeof crearPintadas>;

/** `estrenar` shows a picture that nobody sees yet. */
export function crearPintadas(
  mundo: Mundo,
  pantalla: Pantalla,
  dpr: () => number,
  estrenar: (img: HTMLCanvasElement) => void,
) {
  const casas: readonly DeUnaCasa[] = mundo.hogares.map((hogar) => ({
    hogar,
    capas: null,
    con: null,
    viejas: null,
    desde: -9,
    nuevas: null,
    vacia: null,
    atrasada: null,
    lejos: null,
    cerca: null,
    frente: null,
    deOtraPantalla: false,
    veces: 0,
  }));
  const de = (id: NombreDeCasa): DeUnaCasa => casas.find((p) => p.hogar.id === id)!;
  /** How sharp the picture of an open house has to be. */
  const nitidezDe = (casa: Casa, zoom: number): number =>
    Math.min(NITIDEZ_TOPE, encuadre(casa, pantalla).z * dpr() * Math.max(1, zoom), ANCHO_TOPE / cajaDe(casa).w); // prettier-ignore

  // --- The rooms --------------------------------------------------------------------------------------
  function dejarlas(p: DeUnaCasa): void {
    p.nuevas?.pasos.return(undefined as never);
    p.nuevas = null;
  }
  function empezar(p: DeUnaCasa, con: Con, reloj: number): void {
    dejarlas(p);
    if (p.vacia?.casa !== con.casa || p.vacia.q !== con.q) {
      soltarVacia(p.vacia);
      p.vacia = crearVacia(con.casa, con.q);
    }
    p.nuevas = { con, pasos: pintarAdentro(p.hogar, p.vacia, con.sin), desde: reloj };
    p.atrasada ??= reloj;
  }
  /** Goes on with them for a while, or until they are finished. */
  function seguir(
    p: DeUnaCasa,
    { con, pasos, desde }: NonNullable<DeUnaCasa['nuevas']>,
    hastaElFin: boolean,
    reloj: number,
  ): void {
    // prettier-ignore
    const hasta = performance.now() + UN_RATO;
    let paso = pasos.next();
    while (!paso.done && (hastaElFin || performance.now() < hasta)) paso = pasos.next();
    if (!paso.done) return;
    const nuevas = paso.value,
      // What is taken with the hand goes at once: it is already seen in the hand.
      deUna = !p.capas || con.sin !== null || p.capas.w !== nuevas.w || p.capas.h !== nuevas.h;
    soltarCapas(p.viejas);
    p.viejas = deUna ? null : p.capas;
    if (deUna) soltarCapas(p.capas);
    Object.assign(p, { capas: nuevas, con, nuevas: null, atrasada: null, desde: Math.max(reloj, desde + ESPERA) }); // prettier-ignore
    p.veces++;
  }
  /** Nobody is looking at it from near: it does not fade, and it keeps nothing that is only for that. */
  function guardar(p: DeUnaCasa): void {
    if (p.viejas) {
      soltarCapas(p.viejas);
      p.viejas = null;
      p.veces++;
    }
    if (p.nuevas) return;
    soltarVacia(p.vacia);
    p.vacia = null;
    const q = nitidezDe(p.hogar.casa(), 1);
    if (!p.capas || !p.con || p.capas.q <= q * SE_NOTA) return;
    const grandes = p.capas;
    p.capas = achicar(grandes, q);
    p.con = { ...p.con, q };
    soltarCapas(grandes);
  }

  // --- The front --------------------------------------------------------------------------------------
  function pintarFrente(p: DeUnaCasa): void {
    const casa = p.hogar.casa();
    soltarFachada(p.lejos);
    soltarFachada(p.cerca);
    p.lejos = pintarFachada(p.hogar, camaraAfuera(mundo.casas(), 0, pantalla).z * dpr());
    p.cerca = pintarFachada(p.hogar, nitidezDe(casa, 1));
    // The browser leaves a picture for when it is used, and that would be in the middle of an opening.
    for (const img of [...hojasDe(p.lejos), ...hojasDe(p.cerca)]) estrenar(img);
    p.frente = casa;
    p.deOtraPantalla = false;
    p.veces++;
  }
  /** One of its two sizes in each frame. */
  function cambiarSusLuces(p: DeUnaCasa): boolean {
    const f = [p.lejos!, p.cerca!].find((k) => cambiarLasLuces(k, p.hogar));
    if (!f) return false;
    estrenar(f.muro.img);
    p.veces++;
    return true;
  }

  return {
    de,
    /** Changes each time that a picture of another house changes. */
    versionSin: (id: NombreDeCasa | null): number =>
      casas.reduce((n, p) => n + (p.hogar.id === id ? 0 : p.veces), 0),
    /** One picture is still being painted, or fading into another. */
    ocupadas: (): boolean => casas.some((p) => p.viejas || p.nuevas),
    /**
     * Brings the pictures up to date, one thing in each frame. `sin` is the piece in the hand, and it is only
     * `quieta` when nobody is moving the view: then the open house is painted as sharp as it is seen.
     */
    avanzar(
      activa: NombreDeCasa | null,
      sin: number | null,
      zoom: number,
      quieta: boolean,
      reloj: number,
    ): void {
      let libre = true;
      const primero = [...casas].sort((a, b) => +(b.hogar.id === activa) - +(a.hogar.id === activa)); // prettier-ignore
      for (const p of primero) {
        const { hogar } = p,
          casa = hogar.casa(),
          suya = hogar.id === activa,
          con: Con = { casa, cosas: hogar.cosas(), sin: suya ? sin : null, q: nitidezDe(casa, suya ? zoom : 1) }, // prettier-ignore
          tiene = p.nuevas?.con ?? p.con;
        const cambio = !tiene || tiene.casa !== casa || tiene.cosas !== con.cosas || tiene.sin !== con.sin, // prettier-ignore
          borrosa = !!tiene && con.q > tiene.q * SE_NOTA && (quieta || !suya);
        if (cambio || borrosa) empezar(p, con, reloj);
        // With another shape, the old picture is not of this house anymore.
        const urge = p.con?.casa !== casa || (cambio && reloj - p.atrasada! > TARDE);
        if (p.nuevas && (libre || urge)) {
          seguir(p, p.nuevas, urge, reloj);
          libre = false;
        }
        if (!suya) guardar(p);
        if (p.frente !== casa || (libre && p.deOtraPantalla)) {
          pintarFrente(p);
          libre = false;
        } else if (libre && cambiarSusLuces(p)) libre = false;
      }
    },
    /** With another size of the screen, everything is painted again, without a hurry. */
    otraPantalla(): void {
      for (const p of casas) {
        dejarlas(p);
        if (p.con) p.con = { ...p.con, q: 0 };
        p.deOtraPantalla = !!p.frente;
      }
    },
    /** One of the two layers of a house. While it changes, the old one is still seen under the new one. */
    poner(ctx: Lienzo, p: DeUnaCasa, capa: 'atras' | 'adelante', reloj: number): void {
      const { capas: k, viejas } = p;
      if (!k) return;
      const cuanto = viejas ? limitar((reloj - p.desde) / FUNDE, 0, 1) : 1;
      if (viejas && cuanto < 1) {
        ctx.drawImage(viejas[capa], k.x, k.y, k.w, k.h);
        ctx.globalAlpha = cuanto;
      }
      ctx.drawImage(k[capa], k.x, k.y, k.w, k.h);
      ctx.globalAlpha = 1;
      if (cuanto < 1 || capa === 'atras') return;
      soltarCapas(viejas);
      p.viejas = null;
    },
    soltar(): void {
      for (const p of casas) {
        dejarlas(p);
        soltarVacia(p.vacia);
        soltarCapas(p.capas);
        soltarCapas(p.viejas);
        soltarFachada(p.lejos);
        soltarFachada(p.cerca);
      }
    },
  };
}
