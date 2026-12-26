/* All the light of any hour: the mix of the two of the table that are around it. */
import { mezclar, numeros } from './color';
import { HORAS, type Escrita, type LuzDelDia } from './horas';

type Mezclable = number | readonly Mezclable[];
type Suelta = Record<string, Mezclable>;
const leida = (k: Escrita<LuzDelDia>): LuzDelDia => {
  const lee = (v: unknown): unknown =>
    typeof v === 'string' ? numeros(v) : Array.isArray(v) ? v.map(lee) : v;
  return Object.fromEntries(Object.entries(k).map(([n, v]) => [n, lee(v)])) as unknown as LuzDelDia;
};
const mezcla = (a: Mezclable, b: Mezclable, u: number): Mezclable =>
  typeof a === 'number'
    ? a + ((b as number) - a) * u
    : a.map((x, k) => mezcla(x, (b as readonly Mezclable[])[k], u));
function entre(a: LuzDelDia, b: LuzDelDia, u: number): LuzDelDia {
  const de = a as unknown as Suelta,
    hasta = b as unknown as Suelta;
  return Object.fromEntries(
    Object.keys(de).map((n) => [n, mezcla(de[n], hasta[n], u)]),
  ) as unknown as LuzDelDia;
}

/** The sun is gone and the moon is still low, or the other way round. */
export const RELEVO = { tarde: 21.6, madrugada: 29 };
const CLAVES = conRelevo(HORAS.map(leida));
/** While nobody casts a shadow, the sun and the moon change places and nobody sees a shadow jump. */
function conRelevo(horas: readonly LuzDelDia[]): readonly LuzDelDia[] {
  const nadie = (l: LuzDelDia, h: number): LuzDelDia => {
    // Things have no lit side either.
    const comun = mezclar(...l.cosa, 0.5);
    return {
      ...l,
      ...{ h, sombraA: 0.06, bordeA: 0, rayoA: 0, haloA: 0.1, aguaA: 0.24 },
      cosa: [comun, comun],
    };
  };
  const amanece = horas[0],
    ocaso = horas[horas.length - 2],
    noche = horas[horas.length - 1];
  return [
    ...horas.slice(0, -1),
    nadie(entre(ocaso, noche, 0.45), RELEVO.tarde),
    noche,
    { ...noche, h: 28 },
    { ...nadie(entre(noche, amanece, 0.5), RELEVO.madrugada), donde: [-1080, -60] },
    { ...amanece, h: 30 },
  ];
}

/** From 6 to 30: after midnight it goes on counting, so that the night joins with the next morning. */
export function luzDe(h: number): LuzDelDia {
  const k = CLAVES.findIndex((x) => x.h > h);
  if (k < 0) return CLAVES[CLAVES.length - 1];
  if (!k) return CLAVES[0];
  const a = CLAVES[k - 1],
    b = CLAVES[k],
    u = (h - a.h) / (b.h - a.h);
  // Half way between a straight mix and one that rests at each key.
  return entre(a, b, u * u * (1.5 - u) + u * 0.5);
}
