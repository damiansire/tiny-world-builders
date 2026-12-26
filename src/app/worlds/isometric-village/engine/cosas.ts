/*
 * Everything that stands, from the back to the front. Nobody keeps this list: it is computed from the world, so
 * a thing is here for as long as what makes it appear.
 */
import { computed } from '@angular/core';
import { azar } from '../../../drawings/azar';
import { cerca, farola, pico, plaza, puente } from './aparecen';
import { esSolida, type Cosa, type Tapa } from './cosa';
import { nivelDeCasa } from './derivar';
import { cosaDeCasa } from './edificar';
import { ESCALON, NIVEL_DEL_AGUA, U } from './iso';
import { CELDAS, EN_OBRA, OBRAS, alto, bloque, celda, piso, xDe, yDe } from './mapa';
import type { Mundo } from './mundo';
import { DEL_SUELO, ordenDeBloque } from './orden';
import { cuadrado, redondo, type Sombra } from './sombras';
import type { Casa, Lugar, Terreno } from './tipos';
import { dibujarBaliza } from './dibujo/baliza';
import { dibujarMercado } from './dibujo/mercado';
import { esArbol, porteDe, type NombreDePlanta } from './dibujo/plantas';
import { dibujarTesoreria } from './dibujo/tesoreria';

const CAJAS_DE_OBRA = {
  tesoreria: [150, 200, 84],
  mercado: [130, 186, 74],
  baliza: [74, 180, 56],
} as const;
const DIBUJOS_DE_OBRA = {
  tesoreria: dibujarTesoreria,
  mercado: dibujarMercado,
  baliza: dibujarBaliza,
} as const;
function sombrasDeObra(id: keyof typeof CAJAS_DE_OBRA, x: number, y: number, z: number): Sombra[] {
  if (id === 'mercado') return [{ pie: cuadrado(x, y, 70, 48), h: 92, z }];
  if (id === 'tesoreria')
    return [
      { pie: cuadrado(x, y, 66), h: 10, z },
      { pie: cuadrado(x, y, 46), h: 128, z },
    ];
  return [
    { pie: redondo(x, y, 41), h: 6, z },
    { pie: redondo(x, y, 28), h: 150, z, arriba: redondo(x, y, 17) },
  ];
}
const obras = (t: Terreno): Cosa[] =>
  OBRAS.map(({ id, x: cx, y: cy, w, h }) => {
    const x = (cx + w / 2) * U,
      y = (cy + h / 2) * U,
      z = piso(t, celda(cx, cy)) * ESCALON;
    return {
      clave: id,
      que: 'obra',
      x,
      y,
      z,
      orden: ordenDeBloque({ x: cx, y: cy }, w, h),
      dibujo: { id, caja: CAJAS_DE_OBRA[id], dibujar: DIBUJOS_DE_OBRA[id] },
      sombras: sombrasDeObra(id, x, y, z),
    };
  });

/** Trees of three ages: a wood where all of them are the same size looks like a toy shop. */
const ESTATURA = [0.8, 1, 1.2] as const;
export function cosaDePlanta(c: number, tipo: NombreDePlanta, t: Terreno): Cosa {
  const cx = xDe(c),
    cy = yDe(c),
    enFila = tipo === 'cultivo',
    arbol = esArbol(tipo),
    { alto: h, ancho, viento, dibujar } = porteDe(tipo),
    edad = Math.floor(azar(cx * 5.1 + cy * 9.3) * 3),
    talla = arbol ? ESTATURA[edad] : 1,
    // Out of the middle of its square, each one to its side: that is what hides the grid.
    corre = (q: number): number => (enFila ? 0 : (azar(q) - 0.5) * 17),
    x = (cx + 0.5) * U + corre(cx * 3.7 + cy),
    y = (cy + 0.5) * U + corre(cx + cy * 4.3),
    z = tipo === 'nenufar' ? NIVEL_DEL_AGUA : piso(t, c) * ESCALON,
    semilla = enFila ? ((cx % 4) + 4) % 4 : edad * 13 + 5;
  const r = ancho * talla * (arbol ? 0.86 : 0.7);
  return {
    clave: `planta${c}${tipo}`,
    que: 'planta',
    x,
    y,
    z,
    orden: (x + y) / U,
    dibujo: {
      id: tipo + semilla,
      caja: arbol ? [70, 160, 18] : enFila ? [40, 38, 24] : [36, 58, 22],
      dibujar(g) {
        g.scale(talla, talla);
        dibujar(g, semilla);
      },
    },
    viento,
    fase: cx * 0.5 + cy * 0.3,
    planta: { celda: c, tipo },
    sombras: !h
      ? []
      : arbol
        ? [{ pie: redondo(x, y, r * 0.42), h: h * talla, z, copa: r }]
        : [{ pie: redondo(x, y, r), h, z }],
  };
}

/** The order of the ground of each square. Under what is bigger than a square, it goes right before that. */
function ordenDelSuelo(casas: readonly Casa[], picos: readonly Lugar[]): (c: number) => number {
  const debajo = new Map<number, number>();
  for (const { x, y, w, h } of [
    ...OBRAS,
    ...[...casas, ...picos].map((q) => ({ x: q.x, y: q.y, w: 2, h: 2 })),
  ])
    for (const c of bloque({ x, y }, w, h)) debajo.set(c, ordenDeBloque({ x, y }, w, h) - 0.01);
  return (c) => debajo.get(c) ?? xDe(c) + yDe(c) + DEL_SUELO;
}
/** Raised squares with lower ground behind: something may stand there, and they have to hide its feet. */
function tapas(t: Terreno, orden: (c: number) => number): Tapa[] {
  const tapaAlgo = (c: number, nivel: number): boolean =>
    DETRAS.some(([a, b]) => {
      const q = celda(xDe(c) - a, yDe(c) - b);
      return CELDAS.has(q) && alto(t, q) < nivel;
    });
  return [...t]
    .filter(([c, nivel]) => nivel > 0 && tapaAlgo(c, nivel))
    .map(([celda, nivel]) => ({ celda, nivel, orden: orden(celda) }));
}
/** As far back as the highest ground can hide something. */
const DETRAS = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [2, 2]] as const; // prettier-ignore

export type Cosas = ReturnType<typeof crearCosas>;
export function crearCosas(mundo: Mundo, remache: Cosa) {
  const { terreno, casas, puertas, pilotes } = mundo;
  const deAntes = computed(() => obras(terreno()));
  const casasEnPie = computed(() =>
    casas().map((h) =>
      cosaDeCasa(h, puertas().get(h.id)!.lado, pilotes().get(h.id) ?? 0, nivelDeCasa(terreno(), h)),
    ),
  );
  const plantas = computed(() =>
    [...mundo.plantas()].map(([c, tipo]) => cosaDePlanta(c, tipo, terreno())),
  );
  const deLaCalle = computed(() => [
    ...mundo.cercas().map((e) => cerca(e, terreno())),
    ...mundo.farolas().map((f) => farola(f, terreno())),
  ]);
  const puentes = computed(() => {
    const [t, ocupadas] = [terreno(), mundo.ocupadas()],
      tapa = (c: number): boolean => alto(t, c) > 0 || ocupadas.has(c) || EN_OBRA.has(c);
    return [...mundo.puentes()].flatMap(([c, tramo]) =>
      puente(c, tramo, { calles: mundo.calles(), tapa }),
    );
  });
  const plazas = computed(() => mundo.plazas().flatMap((p) => plaza(p, terreno())));
  const picos = computed(() => mundo.picos().map((p) => pico(p, terreno())));

  const enOrden = (cosas: readonly Cosa[]): readonly Cosa[] =>
    [...cosas].sort((a, b) => a.orden - b.orden);
  /** The hand asks for these many times in each stroke: they do not wait for the plants or the lamps. */
  const solidas = computed(() =>
    enOrden(
      [...deAntes(), ...casasEnPie(), ...plazas(), ...picos(), ...puentes(), remache].filter(
        esSolida,
      ),
    ),
  );
  const todas = computed(() =>
    enOrden([
      ...deAntes(),
      ...casasEnPie(),
      ...plantas(),
      ...deLaCalle(),
      ...puentes(),
      ...plazas(),
      ...picos(),
      remache,
    ]),
  );
  const delSuelo = computed(() => ordenDelSuelo(casas(), mundo.picos()));
  return {
    todas,
    solidas,
    delSuelo,
    tapas: computed((): readonly Tapa[] =>
      tapas(terreno(), delSuelo()).sort((a, b) => a.orden - b.orden),
    ),
    sombras: computed(() => todas().flatMap((o) => o.sombras)),
  };
}
