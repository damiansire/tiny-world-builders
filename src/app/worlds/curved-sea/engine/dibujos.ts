/* The pictures of this world: what each thing looks like, and how much room it takes. */
import { CAJA_DE_ANIMAL, dibujarAnimal, type NombreDeAnimal } from '../../../drawings/animales';
import { CAJA_DE_ASTRO, dibujarAstro, type NombreDeAstro } from '../../../drawings/astros';
import { azar } from '../../../drawings/azar';
import { CAJA_DEL_CAPITAN, dibujarCapitan } from '../../../drawings/capitan-3d';
import { dibujarCasa, loQueOcupa, type Porte } from '../../../drawings/casas';
import { CAJA_DE_COSTA, copa, dibujarCosta } from '../../../drawings/costa';
import { TAU, bola, figura, poligono } from '../../../drawings/pincel';
import { dibujarPlanta } from '../../../drawings/plantas';
import { MADERA, MAR } from './colores';
import type { Caja, Hoja, Hojas } from './hojas';
import type { Lienzo, NombreDeDetalle, NombreDePlanta } from './tipos';

export type Dibujos = ReturnType<typeof crearDibujos>;
/** Of each kind of plant there are three. */
const FORMAS = 3;
/** The ship of the captain is drawn every so many degrees. */
const CADA_GIRO = 6;

export function crearDibujos({ hoja }: Hojas) {
  const costa = (que: keyof typeof CAJA_DE_COSTA, v = 0): Hoja =>
    hoja(que + v, CAJA_DE_COSTA[que], (c) => dibujarCosta(c, que, v));
  return {
    costa,
    planta(que: NombreDePlanta, id: number): Hoja {
      const v = Math.floor(azar(id * 5.3) * FORMAS);
      if (que === 'palmera' || que === 'cerezo' || que === 'coral') return costa(que, v);
      return hoja(que + v, CAJA_DE_PLANTA[que], (c) => dibujarPlanta(c, que, [3, 11, 24][v]));
    },
    detalle(que: NombreDeDetalle, k: number): Hoja {
      if (que === 'roca') return costa('roca', k % 2);
      if (que === 'monton') return costa('nieve', k % 3);
      if (que === 'concha') return costa('concha', k % 3);
      const v = k % CUANTOS[que];
      return hoja(que + v, CAJA_DE_DETALLE[que], (c) => DETALLES[que](c, v));
    },
    farol: (): Hoja => hoja('farol', [-14, -90, 14, 8], farol),
    fuente: (): Hoja => hoja('fuente', [-46, -50, 46, 26], fuente),
    casa(casa: Porte): Hoja {
      const { ancho, pisos, estilo, c } = casa,
        { alto, media } = loQueOcupa(casa),
        pie = c % 4,
        id = `casa${ancho},${pisos},${estilo},${pie}`;
      return hoja(id, [-media - 10, -alto - 34, media + 10, 22], (l) => {
        dibujarCasa(l, casa);
        alPie(l, ancho, pie);
      });
    },
    pilotes: (ancho: number): Hoja =>
      hoja(`pilotes${ancho}`, [-ancho / 2 - 22, 0, ancho / 2 + 22, 46], (c) => pilotes(c, ancho)),
    /** One puff of smoke. */
    bocanada: (): Hoja => hoja('bocanada', [-13, -13, 13, 13], (c) => bola(c, 0, 0, 13, '#fff')),
    capitan(giro: number): Hoja {
      const g = (((Math.round(giro / CADA_GIRO) * CADA_GIRO) % 360) + 360) % 360;
      return hoja(`capitan${g}`, CAJA_DEL_CAPITAN, (c) => dibujarCapitan(c, g));
    },
    animal: (que: NombreDeAnimal, v = 0): Hoja =>
      hoja(que + v, CAJA_DE_ANIMAL[que], (c) => dibujarAnimal(c, que, v)),
    /** They are seen much bigger than what stands on the ground. */
    astro: (que: NombreDeAstro, v = 0): Hoja =>
      hoja(que + v, CAJA_DE_ASTRO[que], (c) => dibujarAstro(c, que, v), MAS_FINO[que]),
  };
}
const MAS_FINO: Readonly<Record<NombreDeAstro, number>> = {
  luna: 1.5,
  gigante: 1.2,
  chica: 1,
  nube: 0.9,
};

type DelJuego = 'manzano' | 'arbusto' | 'pino' | 'sauce' | 'junco' | 'nenufar';
const CAJA_DE_PLANTA: Readonly<Record<DelJuego, Caja>> = {
  manzano: [-52, -118, 52, 10],
  arbusto: [-32, -38, 32, 8],
  pino: [-36, -122, 36, 8],
  sauce: [-54, -112, 54, 10],
  junco: [-20, -56, 26, 8],
  nenufar: [-26, -20, 26, 10],
};

// --- What covers the ground -------------------------------------------------------------------------
type Chico = 'mata' | 'flor' | 'piedra';
const CUANTOS: Readonly<Record<Chico, number>> = { mata: 4, flor: 6, piedra: 3 },
  CAJA_DE_DETALLE: Readonly<Record<Chico, Caja>> = {
    mata: [-22, -30, 22, 5],
    flor: [-24, -38, 26, 6],
    piedra: [-16, -18, 16, 6],
  };
const VERDES = ['#5fa885', '#4d9a78', '#78b98f', '#8cc39a'],
  FLORES = ['#ff8fb3', '#fff6e6', '#ffc85a', '#c9b6ea', '#ff9d7a', '#f7d2e4'];
const DETALLES: Readonly<Record<Chico, (c: Lienzo, v: number) => void>> = {
  mata(c, v) {
    c.fillStyle = VERDES[v % VERDES.length];
    for (const [x, dx, h, w] of [
      [-7, -7, 11 + v, 2.4],
      [-2, -2, 17 + v * 1.4, 2.8],
      [3, 4, 14 + v, 2.6],
      [8, 9, 10, 2.2],
    ]) {
      c.beginPath();
      c.moveTo(x - w, 2);
      c.quadraticCurveTo(x + dx * 0.2, -h * 0.5, x + dx, -h);
      c.quadraticCurveTo(x + dx * 0.4 + w, -h * 0.4, x + w, 2);
      c.fill();
    }
  },
  flor(c, v) {
    DETALLES.mata(c, v % 3);
    const tallos = [
      [-8, 16, 3.1],
      [2, 25, 3.7],
      [11, 15, 2.8],
    ];
    for (const [x, h, r] of tallos.slice(0, 2 + (v % 2))) {
      c.strokeStyle = '#3f8f6d';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x * 0.6, 1);
      c.quadraticCurveTo(x + 2, -h * 0.5, x, -h);
      c.stroke();
      bola(c, x, -h, r * 2.15, 'rgba(43, 27, 51, 0.55)');
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU - Math.PI / 2;
        bola(c, x + Math.cos(a) * r * 1.05, -h + Math.sin(a) * r * 1.05, r * 0.86, FLORES[v]);
      }
      bola(c, x, -h, r * 0.72, v === 2 ? '#d9603f' : '#ffb52e');
    }
  },
  piedra(c, v) {
    c.beginPath();
    c.moveTo(-12, 2);
    c.quadraticCurveTo(-13, -8 - v, -3, -10 - v * 2);
    c.quadraticCurveTo(10, -10 - v, 12, 2);
    c.closePath();
    figura(c, ['#c3b6c4', '#d6c7b4', '#b3a7bd'][v], 2.2);
    c.fillStyle = 'rgba(255, 246, 230, 0.6)';
    c.beginPath();
    c.ellipse(-4, -6 - v, 4, 2, -0.4, 0, TAU);
    c.fill();
  },
};

// --- What is built ----------------------------------------------------------------------------------
function farol(c: Lienzo): void {
  c.beginPath();
  c.ellipse(0, 1, 8, 3.6, 0, 0, TAU);
  figura(c, '#6d5a83', 2.2);
  c.beginPath();
  c.rect(-2.4, -52, 4.8, 53);
  figura(c, '#5b4a72', 2);
  poligono(c, [
    [-9, -54],
    [9, -54],
    [7, -72],
    [-7, -72],
  ]);
  figura(c, '#ffd96a', 2.4);
  bola(c, -1.5, -64, 4, '#fff6d8');
  c.beginPath();
  c.moveTo(-11, -72);
  c.quadraticCurveTo(0, -86, 11, -72);
  c.closePath();
  figura(c, '#5b4a72', 2.2);
}
/** Without its water, that moves. */
function fuente(c: Lienzo): void {
  const elipse = (y: number, rx: number, ry: number, color: string, ancho?: number): void => {
    c.beginPath();
    c.ellipse(0, y, rx, ry, 0, 0, TAU);
    figura(c, color, ancho);
  };
  elipse(2, 42, 19, '#a493b4');
  c.beginPath();
  c.moveTo(-42, 1);
  c.lineTo(-42, -9);
  c.ellipse(0, -9, 42, 18, 0, Math.PI, 0, true);
  c.lineTo(42, 1);
  c.ellipse(0, 1, 42, 19, 0, 0, Math.PI);
  figura(c, '#cbbdd3');
  elipse(-10, 42, 18, '#efe3ea');
  elipse(-9, 34, 13.5, '#6fc7c4', 2);
  c.fillStyle = '#a6e0d4';
  c.beginPath();
  c.ellipse(-8, -12, 17, 5, 0, 0, TAU);
  c.fill();
  poligono(c, [
    [-6, -9],
    [-4, -34],
    [4, -34],
    [6, -9],
  ]);
  figura(c, '#d9ccdf');
  c.beginPath();
  c.moveTo(-17, -40);
  c.quadraticCurveTo(0, -24, 17, -40);
  c.closePath();
  figura(c, '#efe3ea', 2.4);
  elipse(-40, 17, 5.4, '#8fd8cd', 2);
}
/** What holds a house over the water, with the foam around each post. */
function pilotes(c: Lienzo, ancho: number): void {
  const m = ancho / 2;
  for (const x of [-m + 4, -m / 3, m / 3, m - 4]) {
    c.beginPath();
    c.rect(x - 4, 4, 8, 34);
    figura(c, MADERA.oscura);
    c.strokeStyle = MAR.espuma;
    c.lineWidth = 2.4;
    c.beginPath();
    c.ellipse(x, 38, 10, 4, 0, 0, TAU);
    c.stroke();
  }
  c.beginPath();
  c.roundRect(-m - 18, 6, ancho + 36, 9, 3);
  figura(c, MADERA.baranda);
}
/** Steps, bushes and flowers at the foot of a house: without them it looks like a card. */
export function alPie(c: Lienzo, ancho: number, cual: number): void {
  const m = ancho / 2,
    columnas = Math.max(1, Math.round(ancho / 50)),
    puerta = -m + (ancho / columnas) * (Math.floor(columnas / 2) + 0.5);
  c.beginPath();
  c.roundRect(puerta - 16, 5, 32, 6, 2);
  figura(c, '#d9c6a2', 2);
  c.beginPath();
  c.roundRect(puerta - 21, 10, 42, 6, 2.5);
  figura(c, '#e6d6b4', 2);
  for (const [x, r] of [
    [-m - 3, 11],
    [-m + 13, 8],
    [m + 4, 9],
  ])
    copa(
      c,
      [
        [x, 1 - r * 0.6, r],
        [x + r * 0.8, 3 - r * 0.4, r * 0.7],
      ],
      '#4f9f78',
      '#79c096',
    );
  for (let j = 0; j < 5; j++) {
    const x = -m - 8 + azar(j + cual) * 24;
    bola(c, x, -4 - azar(j * 3 + cual) * 9, 2.4, FLORES[(j + cual) % FLORES.length]);
  }
}
