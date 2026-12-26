/*
 * The islands, each one with the light of now. What the hand changed is lit in the same frame; when it is the hour
 * that changed all of them have to be lit again, and they take turns. A picture with light is as big as the one
 * without it, so only the islands that are seen have one.
 */
import type { Camara } from '../../floating-islands/engine/camara';
import type { Cosa } from '../../floating-islands/engine/cosas';
import type { Retrato } from '../../floating-islands/engine/dibujar-cosa';
import type { Hoja, Pintada } from '../../floating-islands/engine/pintura';
import { enCampo } from '../../floating-islands/engine/suelo';
import type { Aguas } from './agua';
import type { EstampasConLuz } from './estampas';
import type { Faro } from './faros';
import { crearLuzDeIsla, type ConSombra, type Reflejada } from './isla';
import type { Mundo } from './mundo';
import { nuevoLienzo, type Talleres } from './talleres';

interface Encendida {
  /** The picture without light that it was made from, and the things that were standing on it. */
  readonly de: Hoja;
  readonly firma: number;
  readonly hoja: Hoja;
  readonly aguas: Aguas;
  /** The hour that it has, and how many had been lit before it. */
  readonly sello: number;
  readonly turno: number;
}
/** How many are lit again in a frame because of the hour. */
const POR_CUADRO = 2;
/** From the edge of the window, in units of the world: what is seen, with all that falls from it and floats. */
const SE_VE = [10, 320] as const,
  /** Here the hand can bring it in a moment. */
  CERCA = [160, 420] as const;
/** What is this far behind the shore, or less, is seen in the water. */
const DETRAS = [26, 60, 100];

export function crearEncendidas(
  mundo: Mundo,
  talleres: Talleres,
  estampas: EstampasConLuz,
  retratoDe: (o: Cosa) => Retrato | null,
  camara: Camara,
) {
  const alumbrarIsla = crearLuzDeIsla(mundo, talleres),
    firmas = new WeakMap<readonly Cosa[], number>();
  let hechas = new Map<number, Encendida>(),
    turno = 0;

  /** Whether a picture is this near of the window. */
  function aMenosDe([ladea, sube]: readonly [number, number], { x, y, w, h }: Hoja): boolean {
    const { cam } = camara,
      { w: ancho, h: alto } = camara.tamano(),
      mx = ancho / 2 / cam.e + ladea,
      my = alto / 2 / cam.e + sube;
    return x < cam.x + mx && x + w > cam.x - mx && y < cam.y + my && y + h > cam.y - my;
  }
  /** Nobody uses them any more. The memory of a canvas is given back late if it is only let go. */
  function soltar(vieja: Encendida, nueva?: Encendida): void {
    if (vieja.hoja.c !== nueva?.hoja.c) vieja.hoja.c.width = 0;
    for (const [z, m] of vieja.aguas) if (m.c !== nueva?.aguas.get(z)?.c) m.c.width = 0;
  }
  /** A number that changes when something appears, goes or moves. */
  function firmaDe(suyas: readonly Cosa[]): number {
    let r = firmas.get(suyas);
    if (r !== undefined) return r;
    r = suyas.length;
    for (const o of suyas) {
      const alto = o.tipo === 'casa' ? o.casa.pisos * o.casa.lado : 0;
      for (const v of [o.x, o.y, o.z, alto, o.tipo.length])
        r = (Math.imul(r, 31) + Math.round(v * 4)) | 0;
    }
    firmas.set(suyas, r);
    return r;
  }
  function encender(
    p: Pintada,
    de: Hoja,
    suyas: readonly Cosa[],
    faros: readonly Faro[],
    firma: number,
    vieja?: Encendida,
  ): Encendida {
    const { agua } = mundo.reflejo(),
      sombras: ConSombra[] = [],
      reflejadas: Reflejada[] = [];
    for (const o of suyas) {
      // A water lily is lying on the water: it has neither.
      const r = o.tipo === 'planta' && o.planta === 'nenufar' ? null : retratoDe(o);
      if (!r) continue;
      const { x, y, z } = o;
      sombras.push({ x, y, z, silueta: estampas.sinLuz(r) });
      if (DETRAS.some((d) => enCampo(agua, x, y + d) > 4))
        reflejadas.push({ x, y, z, estampa: () => estampas.de(r.clave, r.caja, r.dibujar, x) });
    }
    const { cw, ch } = de,
      antes = vieja?.hoja,
      cabe =
        antes &&
        antes.c.width >= cw &&
        antes.c.height >= ch &&
        antes.c.width * antes.c.height < cw * ch * 1.4,
      // The hand is making land: with some room, the next frame does not need another one.
      crece =
        antes && antes.w !== de.w && Math.abs(antes.cw / antes.w - cw / de.w) < 0.01 ? 1.08 : 1,
      c = cabe ? antes.c : nuevoLienzo(cw * crece, ch * crece),
      aguas: Aguas = new Map(vieja?.aguas);
    estampas.conTiempo(() =>
      alumbrarIsla(c.getContext('2d')!, p, de, sombras, reflejadas, faros, aguas),
    );
    const nueva = { de, firma, hoja: { ...de, c }, aguas, sello: mundo.paso(), turno: turno++ };
    if (vieja) soltar(vieja, nueva);
    return nueva;
  }

  return {
    hojaDe: ({ vaiven: { n } }: Pintada): Hoja | null => hechas.get(n)?.hoja ?? null,
    /** With `todo`, none of them waits. */
    avanzar(
      pintadas: readonly Pintada[],
      cosas: readonly (readonly Cosa[])[],
      faros: readonly (readonly Faro[])[],
      completos: boolean,
      todo: boolean,
    ): void {
      const antes = hechas,
        viejas: { readonly turno: number; encender(): void }[] = [];
      hechas = new Map();
      pintadas.forEach((p, i) => {
        const { hoja, escala, vaiven } = p,
          ya = antes.get(vaiven.n),
          suyas = cosas[i] ?? [];
        if (hoja && !aMenosDe(CERCA, hoja)) return;
        if (ya) hechas.set(vaiven.n, ya);
        if (!hoja) return;
        const firma = firmaDe(suyas) + (completos ? 1 : 0),
          encenderla = () =>
            hechas.set(vaiven.n, encender(p, hoja, suyas, faros[i] ?? [], firma, ya));
        // At scale 0 it is about to be painted again: then it will have its light.
        if (ya ? escala && (ya.de !== hoja || ya.firma !== firma) : aMenosDe(SE_VE, hoja))
          encenderla();
        else if (escala && ya?.sello !== mundo.paso())
          viejas.push({ turno: ya?.turno ?? -1, encender: encenderla });
      });
      for (const [n, v] of antes) if (!hechas.has(n)) soltar(v);
      // The one that has waited longest goes first: if the hand does not stop, all of them move forward.
      viejas.sort((a, b) => a.turno - b.turno);
      for (const v of viejas.slice(0, todo ? undefined : POR_CUADRO)) v.encender();
    },
    destruir(): void {
      for (const v of hechas.values()) soltar(v);
      hechas.clear();
    },
  };
}
