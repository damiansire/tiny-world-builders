/* The colors of each style. The light comes later: here everything is as it would be at noon. */
import type { Colores } from './proyeccion';
import type { Estilo } from './tipos';

export const MADERA: Colores = ['#bd7f4f', '#e0a870', '#8f5938'],
  OSCURA: Colores = ['#8c563a', '#b57a52', '#69402d'];

export interface Telas {
  readonly fuerte: string;
  readonly honda: string;
  readonly clara: string;
  readonly esmalte: Colores;
}
export const TELAS: Readonly<Record<Estilo, Telas>> = {
  gema: {
    fuerte: '#e0437f',
    honda: '#a92a63',
    clara: '#f9b9cf',
    esmalte: ['#4aa894', '#7fcdb9', '#33796c'],
  },
  hongo: {
    fuerte: '#d9603f',
    honda: '#a24429',
    clara: '#f6c79c',
    esmalte: ['#c9694a', '#e79a72', '#94482f'],
  },
  taller: {
    fuerte: '#3f9f8c',
    honda: '#2c7466',
    clara: '#b9e3d5',
    esmalte: ['#e0873f', '#f4b26c', '#a95d28'],
  },
};

interface Paredes {
  readonly pared: string;
  readonly papel: string;
  /** The lower part of a wall. */
  readonly zocalo: readonly [string, string, string];
  readonly lado: string;
  readonly madera: string;
  readonly maderaClara: string;
  readonly suelo: readonly string[];
  readonly junta: string;
  /** From the darkest slope of the ceiling to the lightest one. */
  readonly techo: readonly [string, string];
  /** What is seen of a wall, and of the roof, where the house is cut. */
  readonly corte: string;
  readonly corteTecho: readonly string[];
  /** What light there is with nothing on: red, green and blue. */
  readonly ambiente: readonly [number, number, number];
}
export const PAREDES: Readonly<Record<Estilo, Paredes>> = {
  gema: {
    pared: '#f6dcc4',
    papel: '#efc6b8',
    zocalo: ['#c98d5f', '#a86c47', '#e2ab7a'],
    lado: '#dcb9a6',
    madera: '#8f573b',
    maderaClara: '#b67a50',
    suelo: ['#c78a58', '#bb7d4e', '#d39866', '#b57649'],
    junta: '#7c4a34',
    techo: ['#c08a78', '#e6b899'],
    corte: '#ecd3b4',
    corteTecho: ['#d4026a', '#f0167f', '#f637a8', '#e90464', '#b8015f'],
    ambiente: [132, 90, 108],
  },
  hongo: {
    pared: '#f3dfb9',
    papel: '#e6cd9d',
    zocalo: ['#9db27c', '#7f9866', '#bccb95'],
    lado: '#d8c196',
    madera: '#7f5a3e',
    maderaClara: '#a57c57',
    suelo: ['#d8c3a0', '#cbb38f', '#e2d0b0', '#c3ab8a'],
    junta: '#8d7560',
    techo: ['#e4c2a3', '#fbe7cf'],
    corte: '#ead6ae',
    corteTecho: ['#d9603f'],
    ambiente: [130, 96, 100],
  },
  taller: {
    pared: '#c4e0d7',
    papel: '#a9cfc4',
    zocalo: ['#c97b52', '#a9603e', '#dd9468'],
    lado: '#a6d0c2',
    madera: '#7a5040',
    maderaClara: '#a8704a',
    suelo: ['#efe0c0', '#8dbcae', '#e6d3ae', '#7fb0a2'],
    junta: '#5e7f7a',
    techo: ['#98b8ae', '#cfe2da'],
    corte: '#d5e6de',
    corteTecho: ['#4fb39c', '#fdf6ea'],
    ambiente: [126, 106, 116],
  },
};
