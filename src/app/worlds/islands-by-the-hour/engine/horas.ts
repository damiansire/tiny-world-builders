/*
 * The light at some hours of the day, chosen by eye: from the colors of the sky to how long a shadow is. The hours
 * between two of them are the mix.
 */
import type { Color } from './color';

type Par = readonly [Color, Color];
/** All the light of an hour. What ends in `A` is how strong the one with the same name is, from 0 to 1. */
export interface LuzDelDia {
  readonly h: number;
  // Behind the world, from the top to the bottom.
  readonly cielo: readonly [Color, Color, Color, Color];
  readonly estrellas: number;
  readonly polvo: readonly [Color, Color, Color, Color];
  readonly polvoA: number;
  readonly filo: Color;
  readonly filoA: number;
  readonly sol: Color;
  readonly halo: Color;
  readonly haloA: number;
  readonly planeta: readonly [Color, Color, Color];
  readonly aro: Par;
  readonly lejos: Color;
  readonly lejosA: number;
  // The colors of the drawings are multiplied by these. Where there are two: towards the light, and away from it.
  readonly suelo: Color;
  /** The ground that is close to the light. */
  readonly junto: Color;
  readonly roca: Par;
  readonly cosa: Par;
  /** The edge that looks at the light. */
  readonly borde: Color;
  readonly bordeA: number;
  readonly sombra: Color;
  readonly sombraA: number;
  readonly agua: Color;
  readonly aguaA: number;
  // The air between the world and who looks: beams, haze, and the dark of what is far from the light.
  readonly rayo: Color;
  readonly rayoA: number;
  readonly bruma: Color;
  readonly brumaA: number;
  readonly cerca: Color;
  readonly cercaA: number;
  /** How much the lamps and the windows give. */
  readonly luces: number;
  readonly ventanas: number;
  /** Where the sun is, on the screen of the world. */
  readonly donde: readonly [x: number, sy: number];
  /** How much a shadow leans for each unit that its thing is away from the light, and how long it is. */
  readonly largo: readonly [ladea: number, largo: number];
}
type Escrito<T> = T extends Color
  ? string
  : T extends readonly Color[]
    ? { readonly [I in keyof T]: string }
    : T;
/** With its colors as they are written in the table. */
export type Escrita<T> = { readonly [K in keyof T]: Escrito<T[K]> };

export const HORAS: readonly Escrita<LuzDelDia>[] = [
  {
    h: 6,
    cielo: ['#5a6cbc', '#a58fce', '#f3b3b8', '#ffd9b4'],
    polvo: ['#8f86cc', '#c79bd0', '#f2b0bd', '#ffcfb4'],
    polvoA: 0.42,
    filo: '#fff0d2',
    filoA: 0.5,
    estrellas: 0.35,
    sol: '#fff2c4',
    halo: '#ffd9a0',
    haloA: 0.5,
    planeta: ['#8b7ab8', '#b596c6', '#e7bcd0'],
    aro: ['#b795c6', '#f0c6cf'],
    suelo: '#fbe0d2',
    junto: '#fff6e4',
    roca: ['#f3d4d6', '#b9a5cf'],
    cosa: ['#ffeeda', '#d5b8d2'],
    borde: '#fff0c0',
    bordeA: 0.75,
    sombra: '#7a74bc',
    sombraA: 0.72,
    rayo: '#ffe3b0',
    rayoA: 0.6,
    bruma: '#ffd3c0',
    brumaA: 0.2,
    cerca: '#5b4690',
    cercaA: 0.12,
    agua: '#ffd0c0',
    aguaA: 0.36,
    lejos: '#d7a6c6',
    lejosA: 0.6,
    luces: 0.15,
    ventanas: 0.2,
    donde: [-980, -170],
    largo: [0.0016, 0.3],
  },
  {
    h: 9,
    cielo: ['#4f7ac6', '#7ea6e2', '#b5cdf2', '#ecdff0'],
    polvo: ['#8db0e6', '#b0c8f0', '#d9d3f2', '#fff3ee'],
    polvoA: 0.42,
    filo: '#ffffff',
    filoA: 0.5,
    estrellas: 0.16,
    sol: '#fffbe2',
    halo: '#fff3c8',
    haloA: 0.34,
    planeta: ['#8e8ecb', '#ada6dc', '#d3c6ec'],
    aro: ['#aba4da', '#ddd0ee'],
    suelo: '#fffdf2',
    junto: '#ffffff',
    roca: ['#ffffff', '#e8e2f2'],
    cosa: ['#fffef6', '#ecdfef'],
    borde: '#fffbe0',
    bordeA: 0.6,
    sombra: '#6c8cc4',
    sombraA: 0.74,
    rayo: '#fff6d4',
    rayoA: 0.55,
    bruma: '#dfe9ff',
    brumaA: 0.07,
    cerca: '#4a5aa0',
    cercaA: 0.05,
    agua: '#cfeaff',
    aguaA: 0.3,
    lejos: '#aabdec',
    lejosA: 0.62,
    luces: 0,
    ventanas: 0,
    donde: [-700, -440],
    largo: [0.0013, 0.26],
  },
  {
    h: 13,
    cielo: ['#4583cf', '#79b2e8', '#b0d8f4', '#e6eff6'],
    polvo: ['#8fc0ec', '#b6dbf4', '#dcebf6', '#ffffff'],
    polvoA: 0.42,
    filo: '#ffffff',
    filoA: 0.4,
    estrellas: 0.1,
    sol: '#fffdf0',
    halo: '#fffbe0',
    haloA: 0.3,
    planeta: ['#94a0d6', '#b2b6e4', '#d6d2f0'],
    aro: ['#b0b2e0', '#e2dcf2'],
    suelo: '#ffffff',
    junto: '#ffffff',
    roca: ['#ffffff', '#dcdcf0'],
    cosa: ['#ffffff', '#f3ecf4'],
    borde: '#ffffff',
    bordeA: 0.45,
    sombra: '#7f9ec4',
    sombraA: 0.62,
    rayo: '#ffffff',
    rayoA: 0.1,
    bruma: '#e6f2ff',
    brumaA: 0.12,
    cerca: '#4a6aa8',
    cercaA: 0,
    agua: '#d6f0ff',
    aguaA: 0.24,
    lejos: '#b4cdf0',
    lejosA: 0.62,
    luces: 0,
    ventanas: 0,
    donde: [-420, -900],
    largo: [0.0005, 0.3],
  },
  {
    h: 16.3,
    cielo: ['#4f6dbb', '#8f98d8', '#e6bfca', '#ffdfae'],
    polvo: ['#93a0da', '#cdb2dc', '#f6cdb8', '#ffeac2'],
    polvoA: 0.44,
    filo: '#fff3cc',
    filoA: 0.6,
    estrellas: 0.18,
    sol: '#fff6cc',
    halo: '#ffe6a0',
    haloA: 0.45,
    planeta: ['#7f78b8', '#a48fc6', '#d9b6d0'],
    aro: ['#ac92c6', '#f0cbc8'],
    suelo: '#fff2d4',
    junto: '#ffffff',
    roca: ['#fbe2d2', '#bfaed2'],
    cosa: ['#fff2d8', '#dfc4d4'],
    borde: '#fff0b0',
    bordeA: 0.75,
    sombra: '#7478bc',
    sombraA: 0.72,
    rayo: '#ffeab0',
    rayoA: 0.5,
    bruma: '#ffe2b8',
    brumaA: 0.1,
    cerca: '#54448e',
    cercaA: 0.12,
    agua: '#ffe2bc',
    aguaA: 0.34,
    lejos: '#cda8cc',
    lejosA: 0.6,
    luces: 0,
    ventanas: 0.05,
    donde: [-60, -640],
    largo: [0.0007, 0.52],
  },
  {
    h: 18,
    cielo: ['#413a8a', '#8a589f', '#ee8f78', '#ffcf86'],
    polvo: ['#6d55a4', '#b0689f', '#f0976f', '#ffc479'],
    polvoA: 0.5,
    filo: '#ffe59a',
    filoA: 0.85,
    estrellas: 0.42,
    sol: '#fff4bd',
    halo: '#ffcf6b',
    haloA: 0.6,
    planeta: ['#4f3a80', '#7a4f92', '#ffb277'],
    aro: ['#94588f', '#ffb884'],
    suelo: '#ffd690',
    junto: '#fff2c4',
    roca: ['#dfa49a', '#7f6299'],
    cosa: ['#ffdca4', '#9c88b2'],
    borde: '#ffe48c',
    bordeA: 1,
    sombra: '#5f5aa8',
    sombraA: 0.84,
    rayo: '#ffd27a',
    rayoA: 0.6,
    bruma: '#ffb673',
    brumaA: 0.06,
    cerca: '#35185c',
    cercaA: 0.5,
    agua: '#e892b4',
    aguaA: 0.6,
    lejos: '#c57590',
    lejosA: 0.6,
    luces: 0.55,
    ventanas: 0.4,
    donde: [50, -292],
    largo: [0.00105, 0.84],
  },
  {
    h: 19.5,
    cielo: ['#272a7c', '#6a45a4', '#e06cae', '#ffaeb4'],
    polvo: ['#6446a0', '#b0559f', '#f07fae', '#ffb4b8'],
    polvoA: 0.5,
    filo: '#ffd2dc',
    filoA: 0.8,
    estrellas: 0.6,
    sol: '#ffe0d8',
    halo: '#ff9fc0',
    haloA: 0.46,
    planeta: ['#3f2f74', '#5f4088', '#ff9cc0'],
    aro: ['#8a4a92', '#ff9fc2'],
    suelo: '#c9b2e0',
    junto: '#ffd0dc',
    roca: ['#c088ac', '#64508e'],
    cosa: ['#ffc6d8', '#7e7cc4'],
    borde: '#ffc4d8',
    bordeA: 0.9,
    sombra: '#4c4c9e',
    sombraA: 0.74,
    rayo: '#ff9cc4',
    rayoA: 0.42,
    bruma: '#f782b0',
    brumaA: 0.07,
    cerca: '#27145a',
    cercaA: 0.44,
    agua: '#ff8cc0',
    aguaA: 0.52,
    lejos: '#a75c9c',
    lejosA: 0.62,
    luces: 0.9,
    ventanas: 0.65,
    donde: [66, -226],
    largo: [0.0011, 0.95],
  },
  {
    h: 20.9,
    cielo: ['#131a52', '#24408f', '#4a7cc4', '#94c2e4'],
    polvo: ['#2c4c9c', '#4470b8', '#6ea2d6', '#a4cdea'],
    polvoA: 0.42,
    filo: '#c4ecff',
    filoA: 0.6,
    estrellas: 0.85,
    sol: '#dff4ff',
    halo: '#7cc4f0',
    haloA: 0.5,
    planeta: ['#1f2f6e', '#2f4a8c', '#8fd4f4'],
    aro: ['#3c5a9e', '#86c2e6'],
    suelo: '#7ea6e0',
    junto: '#c4ecff',
    roca: ['#7a96cc', '#3c4c86'],
    cosa: ['#9cc0ea', '#566ca8'],
    borde: '#b4ecff',
    bordeA: 0.85,
    sombra: '#34489a',
    sombraA: 0.55,
    rayo: '#7cd0f8',
    rayoA: 0.7,
    bruma: '#5a9ad8',
    brumaA: 0.12,
    cerca: '#0c1446',
    cercaA: 0.42,
    agua: '#8ed0f4',
    aguaA: 0.44,
    lejos: '#416cb0',
    lejosA: 0.62,
    luces: 1,
    ventanas: 0.85,
    donde: [74, -130],
    largo: [0.001, 0.8],
  },
  {
    h: 22.5,
    cielo: ['#090c2c', '#141a4a', '#28296a', '#46407f'],
    polvo: ['#232a66', '#33347c', '#4a3f8a', '#6a4f96'],
    polvoA: 0.42,
    filo: '#8f9ae0',
    filoA: 0.28,
    estrellas: 1,
    sol: '#cfd8ff',
    halo: '#7f86d8',
    haloA: 0.24,
    planeta: ['#1a1d4e', '#262a66', '#6f7cc8'],
    aro: ['#2f3474', '#5a62b0'],
    suelo: '#6a7cc4',
    junto: '#a4b4ee',
    roca: ['#6270b4', '#333a74'],
    cosa: ['#7f90d4', '#4a5698'],
    borde: '#c4d2ff',
    bordeA: 0.56,
    sombra: '#3c4890',
    sombraA: 0.5,
    rayo: '#8f9cf0',
    rayoA: 0,
    bruma: '#4a52a8',
    brumaA: 0.1,
    cerca: '#070a30',
    cercaA: 0.36,
    agua: '#93a6ee',
    aguaA: 0.3,
    lejos: '#2f3680',
    lejosA: 0.62,
    luces: 1,
    ventanas: 0.8,
    donde: [76, 0],
    largo: [0.0009, 0.42],
  },
];
