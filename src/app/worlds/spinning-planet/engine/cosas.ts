/* Everything that stands on the planet, gathered from the signals: where it is, how big, and how it is drawn. */
import { computed } from '@angular/core';
import { azar, limitar } from '../../../drawings/azar';
import { TAU } from '../../../drawings/pincel';
import type { Caida } from './arroyos';
import { cascada, escalera, farol, fuente, largoDeEscalera } from './calle';
import type { Camara } from './camara';
import { LUZ_DE_LA_PUERTA, dibujarCasa, medidas } from './casas';
import { OBRAS } from './lugares';
import { celda } from './malla';
import type { Mundo } from './mundo';
import { DIBUJO_DE_OBRA } from './obras';
import type { Paisaje } from './paisaje';
import { PLANTA } from './plantas';
import { celdaDeFila, dibujarBaranda, dibujarPuente, tramosDe, type Tramo } from './puentes';
import { ALTURA, HUNDE, alturaDe, escalonDe } from './relieve';
import { pico } from './rocas';
import { TALLA, type Que } from './tallas';
import type { Casa, Planta, Puerta, TipoDePlanta } from './tipos';
import { cruz, por, resta, suma, tangente, type V3 } from './vector';
import type { Volumen } from './volumen';

export interface Cosa {
  /** Always the same for the same thing: it says when it was born. */
  readonly clave: string;
  /** Two drawings with the same one are equal, seen from the same place. */
  readonly firma: string;
  readonly que: Que;
  /** Its cell, its place, where it looks, the step it stands on and how high that is: below 0, it floats. */
  readonly c: number;
  readonly n: V3;
  readonly f: V3;
  readonly nivel: number;
  readonly h: number;
  readonly escala: number;
  /** How tall it is, how far its foot and its head go, and how far anything of it goes. */
  readonly alto: number;
  readonly pie: number;
  readonly cabeza: number;
  readonly bulto: number;
  /** `edad` is how long ago it was born, in seconds. */
  pintar(v: Volumen, t: number, edad: number): void;
  /** It is painted on the ground, and the night falls on it there: it has none of its own. */
  readonly deDia?: boolean;
  /** It moves by itself: there are no pictures of it. */
  readonly viva?: boolean;
  /** It puts itself together, so it does not grow. */
  readonly seArma?: boolean;
  readonly casa?: Casa;
  readonly planta?: TipoDePlanta;
  readonly puente?: Tramo;
  /** For the order: it lies behind its place, or in front of it. */
  readonly atras?: number;
  readonly adelante?: number;
}
export type Cosas = ReturnType<typeof crearCosas>;

export const claveDe = {
  casa: (id: number) => `casa${id}`,
  planta: (c: number) => `planta${c}`,
  escalera: (a: number, b: number) => `escalera${a}-${b}`,
  fuente: (c: number) => `fuente${c}`,
  farol: (c: number) => `farol${c}`,
  pico: (c: number) => `pico${c}`,
};

/** Towards who looks at the village: a thing with no front of its own turns there. */
export const SUR = (n: V3): V3 => tangente(n, [0.12, -1, 0.05]);
/** Turned any way, always the same one for the same `k`. */
export function giroDe(n: V3, k: number): V3 {
  const e = SUR(n),
    a = azar(k * 1.3) * TAU;
  return suma(por(e, Math.cos(a)), por(cruz(n, e), Math.sin(a)));
}
/** Two trees of the same kind are not of the same size. */
function tamano({ c, que }: Planta): number {
  if (que === 'manzano' || que === 'cerezo') return 0.78 + azar(c) * 0.34;
  if (que === 'pino' || que === 'pinoNevado') return 0.8 + azar(c) * 0.55;
  return 0.85 + azar(c) * 0.3;
}
/** How long a bridge takes to lay its planks. */
const TIENDE_S = 0.6;

export function crearCosas(mundo: Mundo, paisaje: Paisaje, camara: Camara) {
  type Dato = Pick<Cosa, 'clave' | 'c' | 'n' | 'f' | 'que' | 'pintar'> & Partial<Cosa>;
  function cosa(d: Dato): Cosa {
    const [alto, pie, bulto = pie * 1.25 + 8] = TALLA[d.que],
      e = d.escala ?? 1,
      tierra = mundo.tierra();
    return {
      firma: `${d.clave}|${d.n}|${d.f}`,
      nivel: escalonDe(tierra, d.c),
      h: alturaDe(tierra, d.c),
      escala: e,
      alto: alto * e,
      pie: pie * e,
      cabeza: pie * e,
      bulto: bulto * e,
      ...d,
    };
  }

  const obras = computed(() =>
    OBRAS.map(({ id, c, n, f, escala }) =>
      cosa({
        clave: id,
        que: id,
        c,
        n,
        f,
        escala,
        pintar: DIBUJO_DE_OBRA[id],
        viva: id === 'baliza' || id === 'remache',
      }),
    ),
  );
  /** The same ones as before, where nothing has changed: the land is touched in one place, and there are hundreds. */
  function guardadas<T>(
    clave: (de: T) => number,
    sigue: (de: T, ya: Cosa) => boolean,
    crear: (de: T) => Cosa,
  ): (lista: readonly T[]) => readonly Cosa[] {
    let antes: ReadonlyMap<number, Cosa> = new Map();
    return (lista) => {
      const tierra = mundo.tierra(),
        ahora = new Map<number, Cosa>();
      for (const de of lista) {
        const k = clave(de),
          ya = antes.get(k),
          sirve = ya && ya.nivel === escalonDe(tierra, ya.c) && sigue(de, ya);
        ahora.set(k, sirve ? ya : crear(de));
      }
      antes = ahora;
      return [...ahora.values()];
    };
  }
  const lasCasas = guardadas(
    ({ casa }: Puerta) => casa.id,
    ({ casa, f }, ya) => ya.casa === casa && ya.f === f,
    ({ casa, f }) => {
      const { w, d, alto, techo } = medidas(casa),
        { lejos, radio } = LUZ_DE_LA_PUERTA;
      return cosa({
        clave: claveDe.casa(casa.id),
        firma: `casa${casa.estilo}${casa.ancho}|${casa.pisos}|${casa.c}|${f}`,
        que: 'casa',
        c: casa.c,
        n: celda[casa.c],
        f,
        pintar: (v, _t, edad) => dibujarCasa(v, casa, edad),
        alto: alto + techo,
        pie: w * 0.56,
        cabeza: w * 0.5,
        bulto: Math.max(w * 0.75 + 34, d / 2 + lejos + radio),
        casa,
        seArma: true,
      });
    },
  );
  const lasPlantas = guardadas(
    ({ c }: Planta) => c,
    ({ que }, ya) => ya.planta === que,
    (p) => {
      const { c, que } = p,
        n = celda[c],
        k = azar(c) * 40;
      return cosa({
        clave: claveDe.planta(c),
        firma: `${que}${c}`,
        que,
        c,
        n,
        f: giroDe(n, c),
        escala: tamano(p),
        pintar: (v, t) => PLANTA[que](v, k, t),
        planta: que,
        viva: que === 'junco' || que === 'nenufar' || que === 'flor',
        ...(que === 'nenufar' && { h: 2 - HUNDE }),
      });
    },
  );
  const casas = computed(() => lasCasas(mundo.puertas())),
    plantas = computed(() => lasPlantas(mundo.plantas()));
  const calle = computed(() => {
    const tierra = mundo.tierra(),
      s: Cosa[] = [];
    for (const { c, n, tam } of mundo.picos())
      s.push(
        cosa({
          clave: claveDe.pico(c),
          firma: `pico${c}|${n}|${tam}`,
          que: 'pico',
          c,
          n,
          f: giroDe(n, 3),
          escala: tam,
          pintar: (v) => pico(v, c),
        }),
      );
    for (const c of mundo.plazas()) {
      const n = paisaje.nodos().get(c)!;
      s.push(
        cosa({
          clave: claveDe.fuente(c),
          que: 'fuente',
          c,
          n,
          f: SUR(n),
          pintar: fuente,
          viva: true,
        }),
      );
    }
    for (const { c, n } of mundo.faroles())
      s.push(cosa({ clave: claveDe.farol(c), que: 'farol', c, n, f: SUR(n), pintar: farol }));
    for (const [a, b] of mundo.escaleras()) {
      const n = paisaje.pieDe(a, b),
        // Not from `n` to the low cell: where the path touches the wall they are the same place.
        f = tangente(n, resta(paisaje.nodos().get(a)!, paisaje.nodos().get(b)!)),
        alto = ALTURA[tierra[b] as 1] - alturaDe(tierra, a);
      s.push(
        cosa({
          clave: claveDe.escalera(a, b),
          firma: `escalera${n}|${f}|${alto}`,
          que: 'escalera',
          c: a,
          n,
          f,
          pintar: (v) => escalera(v, alto),
          alto,
          atras: 46,
          bulto: largoDeEscalera(alto) + 30,
        }),
      );
    }
    for (const x of paisaje.arroyos().caidas) s.push(caida(x));
    return s;
  });
  const caida = ({ c, n, f, alto, ancho }: Caida): Cosa =>
    cosa({
      clave: `cascada${c}`,
      que: 'cascada',
      c,
      n,
      f,
      pintar: (v, t) => cascada(v, alto, ancho, t),
      viva: true,
    });
  const puentes = computed(() =>
    paisaje
      .puentes()
      .flatMap(tramosDe)
      .flatMap((b) => {
        const { n, h, desde } = b,
          clave = b.puente.clave + (desde ? `.${desde}` : ''),
          suyo = {
            c: celdaDeFila(b.puente, desde),
            n,
            h,
            f: SUR(n),
            que: 'puente',
            puente: b,
            seArma: true,
            // It goes over the ball: no flat picture of it can be laid again.
            viva: true,
          } as const;
        return [
          cosa({
            ...suyo,
            clave,
            pintar: (v, _t, edad) => dibujarPuente(v, camara, b, limitar(edad / TIENDE_S, 0, 1)),
          }),
          // Who crosses it goes between the two.
          cosa({
            ...suyo,
            clave: `${clave}b`,
            adelante: 26,
            pintar(v, _t, edad) {
              if (edad > TIENDE_S) dibujarBaranda(v, camara, b, false);
            },
          }),
        ];
      }),
  );
  return computed(() => [...obras(), ...casas(), ...plantas(), ...calle(), ...puentes()]);
}
