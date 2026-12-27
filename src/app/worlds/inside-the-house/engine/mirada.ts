/* Where somebody is: outside, turning the planet, or in a house. It opens and closes them. */
import { signal } from '@angular/core';
import { limitar } from '../../../drawings/azar';
import type { Way } from '../../../kit/world';
import { ABIERTA, CERRADA, DURA, GOLPE, type Partes, alAbrir, alCerrar, suave } from './abertura';
import { EN_ORDEN, R, SITIOS } from './afuera/planeta';
import { type Camara, camaraAdentro, camaraAfuera, encuadre, entreCamaras, topes } from './camara';
import type { Mundo } from './mundo';
import type { Casa, NombreDeCasa, Punto } from './tipos';

const CERCA_TOPE = 3,
  /** With two fingers it can be made this small, and then it closes. */
  LEJOS_TOPE = 0.6;
/** How long the camera takes to look at a house that grew. */
const AJUSTA = 0.6;
/** How far the planet turns. */
const GIRO_TOPE = 0.4;

export type Mirada = ReturnType<typeof crearMirada>;
/** What the others have to know when it happens. */
interface AlPasar {
  /** The front moved: how strong. */
  golpe(id: NombreDeCasa, fuerza: number): void;
  cerro(id: NombreDeCasa): void;
}

export function crearMirada(mundo: Mundo, { golpe, cerro }: AlPasar) {
  /** The house that is open. It is one since it begins to open, until it begins to close. */
  const abierta = signal<NombreDeCasa | null>(null),
    /** It is open, and nothing moves: things can be put in it. */
    lista = signal(false),
    salidas = signal<readonly Way[]>([], { equal: (a, b) => a.join() === b.join() });
  const pantalla = { w: 0, h: 0 };
  /** Where it is, and where it goes. */
  const va = { giro: 0, zoom: 1, px: 0, py: 0 },
    meta = { ...va };
  let cam: Camara = { g: 0, x: 0, y: 0, z: 1 },
    /** Where the camera would be, if no house had just changed its size. */
    blanco = cam,
    partes = CERRADA,
    activa: NombreDeCasa | null = null,
    guion: { readonly que: 'abrir' | 'cerrar'; t: number; readonly de: Camara } | null = null,
    /** What was asked for while the front was still moving: it is done as soon as it stops. */
    luego: (() => void) | null = null,
    entro = false,
    /** A house changed its size: the camera goes to its new place, and does not jump. */
    ajuste: { t: number; readonly de: Camara } | null = null,
    casas = mundo.casas();

  const casaActiva = (): Casa => mundo.hogar(activa!).casa();
  const afuera = (): Camara => camaraAfuera(mundo.casas(), va.giro, pantalla);
  const adentro = (): Camara => camaraAdentro(casaActiva(), va, pantalla);
  function limites(): void {
    if (!activa) return;
    const [sx, sy] = topes(casaActiva(), meta.zoom, pantalla);
    meta.px = limitar(meta.px, -sx, sx);
    meta.py = limitar(meta.py, -sy, sy);
  }
  /** With no time in between: the hand is on it. */
  function yaEsta(): void {
    Object.assign(va, meta);
  }
  /** Pixels for each unit, where it goes: with two events in one frame, `cam` still has the size of before. */
  const escala = (): number => (activa ? encuadre(casaActiva(), pantalla).z * meta.zoom : cam.z);

  const quieta = (): boolean =>
    !guion &&
    !ajuste &&
    Math.abs(va.zoom - meta.zoom) < 0.002 &&
    Math.abs(va.giro - meta.giro) < 1e-4 &&
    Math.hypot(va.px - meta.px, va.py - meta.py) < 0.2;

  function abrir(id: NombreDeCasa): void {
    if (abierta() === id) return;
    if (guion) {
      luego = () => abrir(id);
      return;
    }
    activa = id;
    entro = true;
    abierta.set(id);
    // When it does not fit whole, it begins from its left.
    const [sx] = topes(casaActiva(), 1, pantalla);
    Object.assign(meta, {
      zoom: 1,
      px: encuadre(casaActiva(), pantalla).ancha ? 0 : -sx / 2,
      py: 0,
    });
    yaEsta();
    ajuste = null;
    guion = { que: 'abrir', t: 0, de: cam };
    golpe(id, 0.5);
  }
  function cerrar(): void {
    if (!abierta() || !activa) return;
    if (guion) {
      luego = cerrar;
      return;
    }
    va.giro = meta.giro = SITIOS[activa].giro;
    ajuste = null;
    guion = { que: 'cerrar', t: 0, de: cam };
    abierta.set(null);
    lista.set(false);
  }
  function avanzarGuion(dt: number): void {
    if (!guion || !activa) return;
    const antes = guion.t,
      { que, de } = guion,
      t = (guion.t += dt);
    if (que === 'abrir') {
      partes = alAbrir(t);
      blanco = entreCamaras(de, adentro(), partes.cam);
    } else {
      partes = alCerrar(t);
      blanco = entreCamaras(de, afuera(), 1 - partes.cam);
      if (antes < GOLPE && t >= GOLPE) golpe(activa, 1);
    }
    if (t < DURA[que]) return;
    guion = null;
    partes = que === 'abrir' ? ABIERTA : CERRADA;
    if (que === 'abrir') lista.set(true);
    else {
      const id = activa;
      activa = null;
      cerro(id);
    }
    const f = luego;
    luego = null;
    f?.();
  }
  function ajustar(donde: Camara, dt: number): Camara {
    if (!ajuste) return donde;
    ajuste.t += dt;
    if (ajuste.t < AJUSTA) return entreCamaras(ajuste.de, donde, suave(ajuste.t / AJUSTA));
    ajuste = null;
    return donde;
  }
  /** The arrows that lead somewhere. */
  function mirarSalidas(): void {
    if (guion) return salidas.set([]);
    if (!activa) {
      const k = masCerca();
      return salidas.set([...(k > 0 ? ['left' as const] : []), ...(k < EN_ORDEN.length - 1 ? ['right' as const] : [])]); // prettier-ignore
    }
    const [sx, sy] = topes(casaActiva(), meta.zoom, pantalla),
      hay: readonly (readonly [Way, boolean])[] = [
        ['left', meta.px > 1 - sx],
        ['right', meta.px < sx - 1],
        ['up', meta.py > 1 - sy],
        ['down', meta.py < sy - 1],
      ];
    salidas.set(hay.filter(([, si]) => si).map(([way]) => way));
  }
  /** The house that is closest to the middle. */
  const masCerca = (): number =>
    EN_ORDEN.map((id, k) => [Math.abs(SITIOS[id].giro - meta.giro), k]).sort((a, b) => a[0] - b[0])[0][1]; // prettier-ignore

  return {
    abierta: abierta.asReadonly(),
    lista: lista.asReadonly(),
    salidas: salidas.asReadonly(),
    pantalla,
    abrir,
    cerrar,
    /** The one that is not closed: also while it opens, and while it closes. */
    activa: () => activa,
    cam: () => cam,
    partes: (): Partes => partes,
    /** It is opening or closing. */
    moviendo: () => guion?.que ?? null,
    /** Somebody already went into a house. */
    entro: () => entro,
    zoom: () => meta.zoom,
    /** The camera is where it goes. */
    quieta,
    medir(w: number, h: number): void {
      Object.assign(pantalla, { w, h });
      limites();
      yaEsta();
    },
    /** With `deUna`, there is no way: it is already there. */
    avanzar(dt: number, deUna: boolean): void {
      avanzarGuion(deUna ? 9 : dt);
      const f = deUna ? 1 : Math.min(1, dt * 11);
      for (const k of ['giro', 'zoom', 'px', 'py'] as const) va[k] += (meta[k] - va[k]) * f;
      if (casas !== mundo.casas()) {
        casas = mundo.casas();
        if (!deUna) ajuste = { t: 0, de: cam };
        limites();
      }
      if (!guion) {
        if (quieta()) yaEsta();
        blanco = activa ? adentro() : afuera();
      }
      cam = ajustar(blanco, dt);
      mirarSalidas();
    },
    /** By so many pixels to the right: outside, the planet turns; inside, the view goes there. */
    correr(dx: number, dy: number, agarrada: boolean): void {
      if (guion) return;
      const z = escala();
      if (activa) {
        meta.px += dx / z;
        meta.py += dy / z;
        limites();
      } else meta.giro = limitar(meta.giro + dx / z / R, -GIRO_TOPE, GIRO_TOPE);
      if (agarrada) yaEsta();
    },
    /** To the house at that side. */
    pasar(lado: number): void {
      if (guion || Math.abs(va.giro - meta.giro) > 0.02) return;
      meta.giro = SITIOS[EN_ORDEN[limitar(masCerca() + lado, 0, EN_ORDEN.length - 1)]].giro;
    },
    /** `f` times closer. What was under a point of the screen stays under it, or goes to another one. */
    acercar(f: number, de: Punto, minimo = LEJOS_TOPE, a = de): void {
      if (guion || !activa) return;
      const antes = escala();
      meta.zoom = limitar(meta.zoom * f, minimo, CERCA_TOPE);
      const z = escala();
      meta.px += (de[0] - pantalla.w / 2) / antes - (a[0] - pantalla.w / 2) / z;
      meta.py += (de[1] - pantalla.h / 2) / antes - (a[1] - pantalla.h / 2) / z;
      limites();
    },
    yaEsta,
    /** The hand is going to hold what it sees now: where the view was going does not matter anymore. */
    detener(): void {
      Object.assign(meta, va);
    },
    /** From the screen to the planet, without its turn. */
    enElPlano: (x: number, y: number): readonly [number, number] => [
      (x - pantalla.w / 2) / cam.z + cam.x,
      (y - pantalla.h / 2) / cam.z + cam.y,
    ],
  };
}
