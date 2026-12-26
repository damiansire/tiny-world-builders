/**
 * The whole town. The hand writes one signal for each piece, and nothing else. All the rest is computed: each
 * piece looks at its neighbours and decides what it is. When something appears by itself, the notice on the
 * screen shows its line of this file.
 *
 * The rules go in layers. One may ask a neighbour anything of the layers above its own, and of its own layer
 * only what the piece says of itself. That is why they never go around in circles, and why it does not matter
 * which piece was written first.
 */
import { computed, signal, type Signal } from '@angular/core';
import {
  MONTANA,
  alAire,
  encerrada,
  enLasEsquinas,
  entreCasas,
  laPrimera,
  loQueBrota,
  loQueLlena,
  otraPuerta,
  parejas,
  pieDe,
  seUne,
  sobresale,
  tieneFuente,
  trato,
} from './derivar';
import { INICIO } from './inicio';
import { LADOS, PISO, altura, tope } from './mapa';
import { celdas, type Celda } from './tablero';
import type { Dibujo, Escrito, Mano, Pieza } from './tipos';

export type Mundo = ReturnType<typeof crearMundo>;

function crearPieza(c: Celda, mano: Signal<Mano>) {
  const lados: (Pieza | null)[] = [],
    vecinas: Pieza[] = [],
    esquinas: Pieza[][] = [];

  // --- 1. What is written on it ---------------------------------------------------------------------
  const nivel = computed(() => mano().nivel);
  const semilla = computed(() => mano().semilla);
  const casa = computed(() => mano().que === 'casa');
  const camino = computed(() => mano().que === 'camino');
  const obra = computed(() => mano().que === 'obra');
  const vacia = computed(() => mano().que === '');
  const agua = computed(() => nivel() === 0);
  const pisos = computed(() => (casa() ? mano().pisos : 0));
  const suela = computed(() => pieDe(nivel()));
  const puente = computed(() => camino() && agua());
  const palafito = computed(() => casa() && agua());

  // --- 2. What it fills in the air ------------------------------------------------------------------
  const arco = computed(() => (camino() ? entreCasas(yo) : null));
  const volumen = computed(() => loQueLlena(yo));

  // --- 3. How it goes with what is beside it --------------------------------------------------------
  const techo = computed(() => lados.map((v) => trato(volumen(), v?.volumen())));
  const deLaFamilia = (v: Pieza) => v === yo || [1, 2].includes(trato(volumen(), v.volumen()));
  const rincones = computed(() => LADOS.map((k) => !!volumen() && rodeada(k, deLaFamilia)));
  const macizas = computed(() => LADOS.map((k) => rodeada(k, (v) => !!v.volumen())));
  const torre = computed(() => pisos() > 2 && sobresale(yo));
  const chimenea = computed(() => casa() && !torre() && laPrimera(yo));
  const patio = computed(() => vacia() && !agua() && encerrada(yo));

  // --- 4. The door: only one wall has it ------------------------------------------------------------
  const libres = computed(() => (casa() ? c.frentes.filter((k) => alAire(yo, k)) : []));
  const daAlCamino = (k: number) => lados[k]?.camino() || lados[k]?.obra();
  const conVista = (k: number) => lados[k]?.camino() || lados[k]?.agua() || lados[k]?.patio();
  const puerta = computed(() => libres().find(daAlCamino) ?? otraPuerta(yo, libres()));
  const balcones = computed(() => (pisos() > 1 ? libres().filter(conVista) : []));

  // --- 5. The path: it goes to the doors ------------------------------------------------------------
  const conecta = computed(() => (camino() ? LADOS.filter((k) => seUne(yo, k)) : []));
  const sube = (k: number) => lados[k]!.suela() > suela();
  const escaleras = computed(() => conecta().filter(sube));
  const muelle = computed(() => puente() && conecta().length < 2);
  const farol = computed(() => camino() && !puente() && conecta().length === 1);
  const igualQueYo = (v: Pieza) => v.camino() && !v.agua() && v.nivel() === nivel();
  const plaza = computed(() => LADOS.filter((k) => rodeada(k, igualQueYo)));

  // --- 6. What nobody waits for ---------------------------------------------------------------------
  const fuentes = computed(() => plaza().filter((k) => tieneFuente(yo, k)));
  const esMontana = (k: number) => (lados[k]?.nivel() ?? 0) >= MONTANA;
  const cascada = computed(() => (agua() ? c.fondos.filter(esMontana) : []));
  const alVacio = computed(() => (agua() ? c.frentes.filter((k) => !lados[k]) : []));
  const brota = computed(() => loQueBrota(yo));

  /** Everybody around that corner is `si`. At the edge of the planet there is nobody. */
  const rodeada = (k: number, si: (v: Pieza) => boolean) =>
    !c.enElBorde[k] && esquinas[k].every(si);
  /** How high a bridge gets to each side: between two of them it stays up, and on the ground it leans. */
  const llega = (k: number) => (lados[k]!.puente() ? 15 : 1);
  const loQueTapa = (v: Pieza | null): Dibujo['tapan'][number] => {
    const suyo = v?.volumen();
    return suyo ? [altura(suyo.nivel) + suyo.base * PISO, tope(suyo)] : null;
  };

  /** All of it together. If none of it changed, the piece is not drawn again. */
  const dibujo = computed(
    (): Dibujo => {
      const d = {
        nivel: nivel(),
        que: mano().que,
        volumen: volumen(),
        techo: techo(),
        rincones: rincones(),
        macizas: macizas(),
        torre: torre(),
        chimenea: chimenea(),
        puerta: puerta(),
        balcones: balcones(),
        palafito: palafito(),
        puente: puente(),
        muelle: muelle(),
        arco: arco(),
        conecta: conecta(),
        llegan: puente() ? conecta().map(llega) : [],
        escaleras: escaleras().map((k) => [k, lados[k]!.suela() - suela()] as const),
        plaza: plaza(),
        fuentes: fuentes(),
        farol: farol(),
        patio: patio(),
        brota: brota(),
        cascada: cascada().map((k) => [k, lados[k]!.nivel()] as const),
        alVacio: alVacio(),
        tapan: lados.map(loQueTapa),
      };
      return { ...d, clave: JSON.stringify(d) };
    },
    { equal: (a, b) => a.clave === b.clave },
  );

  const yo: Pieza = {
    id: c.id,
    c,
    lados,
    vecinas,
    esquinas,
    mano,
    nivel,
    agua,
    casa,
    camino,
    obra,
    vacia,
    semilla,
    pisos,
    suela,
    puente,
    arco,
    volumen,
    techo,
    torre,
    chimenea,
    patio,
    puerta,
    conecta,
    plaza,
    dibujo,
  };
  /** Nobody can be asked until all the pieces are there. */
  const presentar = (piezas: readonly Pieza[]): void => {
    lados.push(...c.lados.map((j) => piezas[j] ?? null));
    vecinas.push(...lados.filter((v) => v !== null));
    esquinas.push(...enLasEsquinas(yo, piezas));
  };
  return { yo, presentar };
}

const lasMismas = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** All the pieces, made from what is written on each one. */
function crearPueblo(manos: readonly Signal<Mano>[]) {
  const hechas = celdas.map((c) => crearPieza(c, manos[c.id])),
    piezas = hechas.map((h) => h.yo);
  for (const h of hechas) h.presentar(piezas);

  const torres = computed(() => piezas.filter((p) => p.torre()));
  const guirnaldas = computed(() => parejas(torres()), { equal: lasMismas });
  /** Where somebody lives: one home for each roof. */
  const hogares = computed(() => piezas.filter((p) => p.torre() || p.chimenea()).map((p) => p.id));
  const dibujos = computed(() => piezas.map((p) => p.dibujo()));
  return { piezas, guirnaldas, hogares, dibujos };
}

export function crearMundo(inicio: Escrito = INICIO) {
  const manos = inicio.map((m) => signal(m));
  const pueblo = crearPueblo(manos);

  /** What the hand would write. The same rules, over another town that has only that difference. */
  const idea = signal<{ readonly id: number; readonly mano: Mano } | null>(null);
  const enLaIdea = (id: number) => computed(() => (idea()?.id === id ? idea()!.mano : manos[id]()));
  const ensayo = crearPueblo(manos.map((_, id) => enLaIdea(id)));

  return {
    manos,
    ...pueblo,
    idea,
    ensayo,
    /** All that the hand wrote until now. What is written never changes, so keeping it costs nothing. */
    foto: (): Escrito => manos.map((m) => m()),
    volver(f: Escrito): void {
      manos.forEach((m, id) => m.set(f[id]));
    },
  };
}
