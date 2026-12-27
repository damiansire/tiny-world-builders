/* The ground, from below: two sheets of the edge of the planet, the water, and up to five of land. */
import { azar } from '../../../drawings/azar';
import { P0 } from './camara';
import { SUELO, capa, limites, pegarHoja, trazar, type Capa, type Colores } from './hoja';
import {
  imprimirCaminos,
  imprimirManchas,
  imprimirMatas,
  imprimirPies,
  losas,
  pisa,
} from './impreso';
import { en } from './campo';
import { fino } from './lineas';
import { HOJA, orilla } from './pagina';
import type { TallerDePapel } from './papel';
import type { Recortes } from './recortes';
import type { Lienzo, Linea, Papel } from './tipos';

export interface HojaPintada extends Capa {
  /** The same key is the same picture. */
  readonly clave: string;
  /** The height it is painted for. */
  readonly h: number;
  /** Its nearest edge: the book lifts it when the roll has passed there. */
  readonly z: number;
  /** What stands on it, or null for the edge and the water. */
  readonly nivel: number | null;
}
/** One sheet each: one that can be used again, or how to paint it. */
export type Paso =
  { readonly lista: HojaPintada } | { readonly lista?: undefined; pintar(): HojaPintada };

/** The water is not as deep as a sheet is thick. */
export const AGUA_H = -HOJA * 0.8;
export const alturaDe = (nivel: number): number => (nivel < 0 ? AGUA_H : nivel * HOJA);
const ORILLAS: readonly (readonly [crece: number, nivel: number, colores: Colores])[] = [
  [38, -2, ['#a992cf', '#8b74b6', '#66508f']],
  [19, -1, ['#ecd3a0', '#cfae78', '#9c7b52']],
];

/** A short name for many numbers. */
function firmar(...grupos: readonly (readonly number[])[]): string {
  let a = 7,
    n = 0;
  for (const g of grupos) {
    for (const v of g) a = (a * 31.7 + v) % 1e9;
    n = n * 31 + g.length;
  }
  return `${n}:${a}`;
}
const numeros = (lineas: readonly Linea[]): number[] => lineas.flatMap((l) => l.flat());

/** A step for each sheet, so that a frame can paint only one. `antes` are the ones that may still serve. */
export function pasosDelSuelo(
  m: Papel,
  e: number,
  antes: readonly HojaPintada[],
  papel: TallerDePapel,
  recortes: Recortes,
): Paso[] {
  const { hondo, pisos } = m.hojas;
  function paso(
    lineas: readonly Linea[],
    h: number,
    grosor: number,
    nivel: number | null,
    impreso: string,
    dibujar: (g: Lienzo) => void,
  ): Paso {
    const clave = [e, h, firmar(numeros(lineas)), impreso].join('|'),
      lista = antes.find((q) => q.clave === clave);
    if (lista) return { lista };
    return {
      pintar() {
        const [x0, y0, x1, y1] = limites(lineas, h),
          // The grass of its far edge stands out of it.
          sale = nivel === null ? 6 : 60,
          caja = [x0 - 6, y0 - sale, x1 - x0 + 30, y1 - y0 + sale + grosor + 16] as const,
          z = Math.min(...lineas.flatMap((l) => l.map((p) => p[1])));
        const c = capa(caja, e, (g) => {
          dibujar(g);
          papel.conGrano(g);
        });
        return { ...c, clave, h, z, nivel };
      },
    };
  }

  const pasos = ORILLAS.map(([crece, nivel, colores]) => {
    const l = [orilla(crece)],
      grosor = HOJA * 0.86;
    return paso(l, nivel * HOJA, grosor, null, '', (g) =>
      pegarHoja(g, l, nivel * HOJA, colores, grosor),
    );
  });
  const costa = firmar(numeros(hondo), numeros(pisos[0]));
  pasos.push(paso([orilla(-3)], AGUA_H, 0, null, costa, (g) => pintarAgua(g, m)));
  pisos.forEach((lineas, k) => {
    if (!lineas.length) return;
    const h = k * HOJA,
      grosor = HOJA * 0.88;
    pasos.push(
      paso(lineas, h, grosor, k, loImpreso(m, k), (g) => {
        pegarHoja(g, lineas, h, SUELO[k], grosor, () => {
          imprimirManchas(g, k, h);
          imprimirPies(g, h);
          imprimirCaminos(g, m, k, h);
        });
        imprimirMatas(g, m.pasto, k, papel, recortes);
      }),
    );
  });
  return pasos;
}
/** What of the world is printed on one sheet. While it is the same, that sheet is not painted again. */
function loImpreso({ altura, camino, plazas, fachadas, pasto }: Papel, k: number): string {
  const cerca = (x: number, z: number): boolean => Math.abs(en(altura, x, z) - k) < 2.1;
  return firmar(
    camino.flatMap((t) =>
      fino(t.puntos)
        .filter(([x, z]) => pisa(altura, k, x, z))
        .flat(),
    ),
    plazas.filter((p) => cerca(p.x, p.z)).flatMap((p) => [p.x, p.z, p.radio]),
    // With its number: they are not all of the same color.
    fachadas.flatMap((c) =>
      losas(c).flatMap(([x, z], n) => (pisa(altura, k, x, z) ? [x, z, n] : [])),
    ),
    pasto.filter((q) => q.nivel === k).map((q) => q.k),
  );
}

function pintarAgua(g: Lienzo, { hojas: { hondo, pisos }, altura }: Papel): void {
  const h = AGUA_H;
  trazar(g, P0, [orilla(-3)], h);
  g.fillStyle = '#6cc6cd';
  g.fill();
  g.save();
  g.clip();
  // The foam follows the coast.
  trazar(g, P0, pisos[0], h);
  g.lineJoin = 'round';
  for (const [ancho, color] of [
    [34, '#a5e2e2'],
    [20, '#d6f4ef'],
  ] as const) {
    g.lineWidth = ancho;
    g.strokeStyle = color;
    g.stroke();
  }
  trazar(g, P0, hondo, h);
  g.lineWidth = 5;
  g.strokeStyle = '#b5e8e8';
  g.stroke();
  g.fillStyle = '#2f7f9c';
  g.fill('evenodd');
  g.save();
  g.clip('evenodd');
  trazar(g, P0, hondo, h, 0, 9);
  g.fillStyle = '#48a7bb';
  g.fill('evenodd');
  g.restore();

  g.lineCap = 'round';
  g.lineWidth = 2.4;
  g.strokeStyle = 'rgba(220, 247, 246, .6)';
  g.beginPath();
  for (let k = 0; k < 260; k++) {
    const x = (azar(k * 1.9) - 0.5) * 2350,
      z = azar(k * 3.1) * 1200,
      l = 9 + azar(k) * 12;
    if (en(altura, x, z) > -0.8) continue;
    const [u, v] = P0(x, z, h);
    g.moveTo(u - l, v);
    g.quadraticCurveTo(u - l / 2, v - 4, u, v);
    g.quadraticCurveTo(u + l / 2, v + 4, u + l, v);
  }
  g.stroke();
  g.restore();
}
