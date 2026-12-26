/* The colors that more than one part of the world paints with. */
import type { Tonos } from './trazos';

export const MAR = {
  /** From the horizon to our feet. */
  hondo: ['#ffdcb4', '#8cc5c6', '#4f9fb8', '#3b84a3', '#317396', '#2c688e'],
  claro: '#3a7fa0',
  oscuro: '#28618a',
  bajo: '#4fafba',
  orilla: '#86d3c8',
  mojada: '#93dacd',
  onda: '#7cc3cc',
  espuma: '#fff6e6',
} as const;
export const SOMBRA = 'rgba(38, 34, 92, 0.24)',
  FILO = '#3a342a';
export const ARENA = {
  piso: '#f3dfb2',
  borde: '#fcedc9',
  linea: '#7a5a5e',
  pared: ['#e8cb95', '#d9b985', '#bf9c78'] satisfies Tonos,
} as const;
/** The grass of the plain and of each terrace: the higher, the lighter. */
export const PASTO = ['#a9c8a4', '#b4cfa2', '#c1d6a6', '#cfdcb4'] as const,
  PASTO_CLARO = '#bfd8ac',
  PASTO_OSCURO = ['#8fb995', '#98bd94', '#a3c298', '#b5cba8'] as const,
  PASTO_BORDE = '#e3edc0';
/** The slopes under the plain and under each terrace. */
export const PARED: readonly Tonos[] = [
  ['#a8c08c', '#86a880', '#6b8e78'],
  ['#c79f78', '#ab8066', '#83605f'],
  ['#c0a08a', '#a3808a', '#7a5f78'],
  ['#b8a5bd', '#9a87ab', '#74638d'],
];
export const CAMINO = { piso: '#efdab0', borde: '#b3966f', piedra: '#d9bf92' } as const;
export const MADERA = { oscura: '#8a5f4c', media: '#d9a470', baranda: '#c98f5e' } as const;
