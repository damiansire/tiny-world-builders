/* Everything that stands on the ball, in one list: where it is, which picture it has and how it moves. */
import { computed } from '@angular/core';
import type { NombreDeObra } from '../../../drawings/obras';
import { conFuente } from './derivar';
import type { Dibujos } from './dibujos';
import type { V3 } from './esfera';
import type { Caja, Hoja, Hojas } from './hojas';
import { OBRAS } from './inicio';
import type { Mundo } from './mundo';
import { ALTURA, nivelEn } from './suelo';
import type { CasaEnPie, Detalle, Planta } from './tipos';

export interface Cosa {
  /** It is the same thing while this does not change. */
  readonly clave: string;
  readonly p: V3;
  readonly nivel: number;
  readonly alto: number;
  /** Its size, and how far its shadow goes: with 0 it has none. */
  readonly e: number;
  readonly sombra: number;
  /** Null while its picture loads. */
  hoja(): Hoja | null;
  /** How much the wind moves it, and where in the wind it is. */
  readonly viento?: number;
  readonly f?: number;
  /** How far its light goes. */
  readonly alumbra?: number;
  /** It is seen upside down in the water, when there is water in front of it. */
  readonly refleja?: number;
  /** Half of what it covers, in units: the ship is seen through it. */
  readonly tapa: number;
  /** Grass and stones: from far they are not painted. */
  readonly chica?: true;
  readonly casa?: CasaEnPie;
  /** Nobody can take it away: it is not made by the hand. */
  readonly fija?: true;
  readonly mueve?: 'faro' | 'fuente';
  /** Where it is seen, when what moves goes out of its picture. */
  readonly caja?: Caja;
}
export const claveDeCasa = (id: number): string => `casa${id}`;
/** The light of a lighthouse goes farther than its tower. */
const CON_HAZ: Caja = [-170, -152, 170, 12];
const EN_EL_AGUA = ['nenufar', 'coral', 'junco'];

/** What comes out of an object that never changes, only once. */
function deCada<A extends object, B>(f: (a: A) => B): (a: A) => B {
  const hechos = new WeakMap<A, { readonly b: B }>();
  return (a) => {
    let h = hechos.get(a);
    if (!h) hechos.set(a, (h = { b: f(a) }));
    return h.b;
  };
}

export function crearCosas(mundo: Mundo, dibujos: Dibujos, hojas: Hojas): () => readonly Cosa[] {
  const deDetalle = deCada(({ k, p, que, alto, e }: Detalle): Cosa => {
      const hoja = dibujos.detalle(que, k),
        roca = que === 'roca';
      return {
        clave: `d${k}${que}`,
        p,
        nivel: 0,
        alto,
        e,
        sombra: 0,
        hoja: () => hoja,
        viento: que === 'mata' || que === 'flor' ? 0.09 : 0,
        f: k,
        refleja: roca ? 80 : 0,
        tapa: 40,
        chica: true,
      };
    }),
    dePlanta = deCada(({ id, p, que, nivel, e }: Planta): Cosa => {
      const hoja = dibujos.planta(que, id),
        arbol = !EN_EL_AGUA.includes(que),
        bajo = que === 'arbusto';
      return {
        clave: `planta${id}${que}`,
        p,
        nivel,
        alto: ALTURA[nivel],
        e: e * (bajo ? 0.95 : 0.88),
        sombra: bajo ? 24 : arbol ? 36 : 0,
        hoja: () => hoja,
        viento: arbol && !bajo ? 0.022 : 0,
        f: id,
        refleja: arbol ? 80 : 0,
        tapa: 40,
      };
    }),
    deCasa = deCada((casa: CasaEnPie): Cosa => {
      const hoja = dibujos.casa(casa);
      return {
        clave: claveDeCasa(casa.id),
        p: casa.p,
        nivel: casa.nivel,
        alto: casa.alto,
        e: 1,
        sombra: casa.pilotes ? 0 : casa.ancho * 0.62,
        hoja: () => hoja,
        refleja: 150,
        tapa: casa.ancho * 0.6,
        casa,
      };
    });
  const detalles = computed(() => mundo.detalle().map(deDetalle)),
    plantas = computed(() => mundo.plantas().map(dePlanta)),
    casas = computed(() => mundo.enPie().map(deCasa));
  const construido = computed((): Cosa[] => {
    const islas = mundo.islas(),
      en = (p: V3) => {
        const nivel = nivelEn(p, islas);
        return { p, nivel, alto: ALTURA[nivel] };
      };
    return [
      ...mundo.faroles().map((f): Cosa => ({
        ...en(f.p),
        clave: f.id,
        alto: f.alto,
        e: 0.9,
        sombra: 8,
        hoja: dibujos.farol,
        alumbra: 50,
        refleja: 80,
        tapa: 40,
      })),
      ...mundo.faros().map((f): Cosa => {
        const hoja = dibujos.costa('faro');
        return {
          ...en(f.p),
          clave: f.id,
          e: 1,
          sombra: 34,
          hoja: () => hoja,
          refleja: 80,
          tapa: 40,
          mueve: 'faro',
          caja: CON_HAZ,
          fija: true,
        };
      }),
      ...OBRAS.map((o): Cosa => ({
        ...en(o.p),
        clave: o.id,
        e: o.e,
        sombra: o.sombra,
        hoja: () => hojas.obra(o.id satisfies NombreDeObra),
        refleja: 170,
        tapa: 110,
        fija: true,
      })),
      ...mundo
        .plazas()
        .filter(conFuente)
        .map((z): Cosa => ({
          ...en(z.p),
          clave: `fuente${z.id}`,
          e: 0.95,
          sombra: 40,
          hoja: dibujos.fuente,
          alumbra: 78,
          tapa: 40,
          mueve: 'fuente',
        })),
    ];
  });
  return computed(() => [...detalles(), ...plantas(), ...construido(), ...casas()]);
}
