/**
 * Three houses: four signals that the hand writes, and everything else computed from them. When something
 * appears by itself, the notice on the screen shows its line of this file.
 */
import { type Signal, computed, signal } from '@angular/core';
import {
  charcosDeLuz,
  conSol,
  deLosQueApoyan,
  escalerasDe,
  haciaLaMesa,
  nombresDe,
  pisosConLuz,
  sombrasDe,
  tareasDe,
  tubosDe,
} from './derivar';
import { INICIO } from './inicio';
import type { Casa, Cosa, Escrito, NombreDeCasa } from './tipos';

export type Mundo = ReturnType<typeof crearMundo>;
export type Hogar = ReturnType<typeof crearHogar>;

export function crearMundo(inicio: Escrito = INICIO) {
  // --- What the hand writes -------------------------------------------------------------------------
  const casas = signal(inicio.casas);
  const muebles = signal(inicio.muebles);
  const luces = signal(inicio.luces);
  const ventanas = signal(inicio.ventanas);

  // --- What comes out of it, in each house ----------------------------------------------------------
  const hogares = inicio.casas.map(({ id }) => crearHogar(id, { casas, muebles, luces, ventanas }));
  let serie = 1 + Math.max(0, ...[inicio.muebles, inicio.luces, inicio.ventanas].flat().map((m) => m.id)); // prettier-ignore

  return {
    casas,
    muebles,
    luces,
    ventanas,
    hogares,
    hogar: (id: NombreDeCasa): Hogar => hogares.find((h) => h.id === id)!,
    /** The name of the next thing. Some look different depending on it, so it is known before it is put. */
    get proximo(): number {
      return serie;
    },
    estrenar: (): number => serie++,
    /** All that the hand wrote until now. The lists never change, so keeping one costs nothing. */
    foto: (): Escrito => ({
      casas: casas(),
      muebles: muebles(),
      luces: luces(),
      ventanas: ventanas(),
    }),
    volver(f: Escrito): void {
      casas.set(f.casas);
      muebles.set(f.muebles);
      luces.set(f.luces);
      ventanas.set(f.ventanas);
    },
  };
}

type Escribe = { readonly [K in keyof Escrito]: Signal<Escrito[K]> };
/** What happens in the other houses changes nothing in this one: its lists are still the same. */
const mismos = { equal: <T>(a: readonly T[], b: readonly T[]) => a.length === b.length && a.every((x, k) => x === b[k]) }; // prettier-ignore

function crearHogar(id: NombreDeCasa, { casas, muebles, luces, ventanas }: Escribe) {
  const casa = computed((): Casa => casas().find((c) => c.id === id)!);
  const suyos = computed(() => muebles().filter((m) => m.casa === id), mismos);
  const lamparas = computed(() => luces().filter((l) => l.casa === id), mismos);
  const vanos = computed(() => ventanas().filter((v) => v.casa === id), mismos);
  const cosas = computed((): readonly Cosa[] => [...suyos(), ...lamparas(), ...vanos()]);

  const apoyados = computed(() => deLosQueApoyan(suyos(), lamparas()));
  const escaleras = computed(() => escalerasDe(casa(), apoyados()));
  const charcos = computed(() => charcosDeLuz(vanos(), lamparas(), suyos()));
  const sombras = computed(() => sombrasDe(suyos(), charcos()));
  const tubos = computed(() => tubosDe(casa(), suyos()));
  const sillas = computed(() => haciaLaMesa(suyos()));
  const flores = computed(() => conSol(suyos(), charcos()));
  const tareas = computed(() => tareasDe(suyos(), lamparas(), vanos()));
  const nombres = computed(() => nombresDe(casa(), suyos()), mismos);
  const encendidos = computed(() => pisosConLuz(casa(), charcos()), mismos);

  return {
    id,
    casa,
    suyos,
    lamparas,
    vanos,
    cosas,
    escaleras,
    charcos,
    sombras,
    tubos,
    sillas,
    flores,
    tareas,
    nombres,
    encendidos,
  };
}
