/* The colors of the brush, each one from its shade to its light. */
export const LARGO = [
  '#20574f',
  '#29695b',
  '#347b63',
  '#438e69',
  '#57a16f',
  '#70b476',
  '#90c67f',
  '#b6d88d',
];
export const CORTO = [
  '#5d9c62',
  '#71ac67',
  '#86bb6e',
  '#9ac877',
  '#aed381',
  '#c2dd8e',
  '#d5e69d',
  '#e6eeb2',
];
export const TIERRA = ['#80604c', '#9c785a', '#b9936c', '#d2b086'];
export const CAMINO = ['#b98f69', '#d9bb90', '#ead3ab', '#f7e8c9'];
/** How many tones each green has. */
export const TONOS = 8;

/** All of them in one list, and where each kind begins. */
export const PINCELES = [...LARGO, ...CORTO, ...TIERRA, ...CAMINO];
export const DE_CORTO = TONOS,
  DE_TIERRA = 2 * TONOS,
  DE_CAMINO = DE_TIERRA + TIERRA.length;

export const PETALOS = ['#fffdf4', '#ffd75e', '#ff9fcf', '#c9b6ff', '#ff8f7a'];
/** What flies when the grass is cut or combed. */
export const BRIZNAS = ['#90c67f', '#c2dd8e', '#57a16f'];
