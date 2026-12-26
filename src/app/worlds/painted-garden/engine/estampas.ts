/* Each drawing is made once and stamped many times. The ones that were not used for long go away. */
import { DIBUJO_DE_OBRA } from './dibujos/obras';
import type { crearCasas } from './dibujos/casa';
import { cajaDeCasa } from './dibujos/casa';
import { CAJA_DE_FAROL, CAJA_DE_FUENTE, dibujarFarol, dibujarFuente } from './dibujos/menudas';
import { CAJA_DE_NAVE, CASCOS, dibujarNave } from './dibujos/nave';
import { PLANTAS, VARIEDADES } from './dibujos/plantas';
import { cajaDePuente, dibujarPuente } from './dibujos/puente';
import type { Cosa } from './cosas';
import { estampar, soltarHoja, type Estampa } from './lienzo';
import type { NombreDeObra } from './planeta';
import type { Caja, Casa, Especie, Lienzo, Puente } from './tipos';

/** From this many on, the ones that are not on the screen go away. */
const CUPO = 260;
const CAJA_DE_PLANTA: Caja = [-84, -132, 84, 40];

/** The room that the picture of each thing needs around its feet. */
export function cajaDe(o: Cosa): Caja {
  switch (o.tipo) {
    case 'casa':
      return cajaDeCasa(o.casa);
    case 'obra':
      return DIBUJO_DE_OBRA[o.obra.id].caja;
    case 'puente':
      return cajaDePuente(o.puente);
    case 'planta':
      return CAJA_DE_PLANTA;
    case 'farol':
      return CAJA_DE_FAROL;
    case 'fuente':
      return CAJA_DE_FUENTE;
  }
}

export type Estampas = ReturnType<typeof crearEstampas>;
/** `escala` is how many pixels each unit has. */
export function crearEstampas(escala: number, casas: ReturnType<typeof crearCasas>) {
  const hechas = new Map<string, { readonly e: Estampa; usada: number }>();
  let cuadro = 0;
  function de(clave: string, caja: () => Caja, dibujar: (ctx: Lienzo) => void): Estampa {
    let h = hechas.get(clave);
    if (!h) hechas.set(clave, (h = { e: estampar(caja(), escala, dibujar), usada: cuadro }));
    h.usada = cuadro;
    return h.e;
  }
  return {
    /** Once in each frame. */
    avanzar(): void {
      cuadro++;
      if (hechas.size <= CUPO) return;
      for (const [clave, { e, usada }] of hechas) {
        if (hechas.size <= CUPO) return;
        if (cuadro - usada < 60) continue;
        soltarHoja(e);
        hechas.delete(clave);
      }
    },
    casa: (c: Casa) =>
      de(
        `casa${[c.estilo, c.ancho, c.pisos, c.giro, c.id].join()}`,
        () => cajaDeCasa(c),
        (ctx) => casas.dibujar(ctx, c),
      ),
    planta: (que: Especie, id: number) => {
      const cual = id % VARIEDADES;
      return de(
        `${que}${cual}`,
        () => CAJA_DE_PLANTA,
        (ctx) => PLANTAS[que].dibujar(ctx, cual),
      );
    },
    obra: (id: NombreDeObra) => de(id, () => DIBUJO_DE_OBRA[id].caja, DIBUJO_DE_OBRA[id].dibujar),
    farol: () => de('farol', () => CAJA_DE_FAROL, dibujarFarol),
    fuente: () => de('fuente', () => CAJA_DE_FUENTE, dibujarFuente),
    puente: (p: Puente, parte: 'detras' | 'delante') =>
      de(
        `puente${parte}${[p.ax, p.ay, p.bx, p.by, p.muelle].join()}`,
        () => cajaDePuente(p),
        (ctx) => dibujarPuente(ctx, p, parte),
      ),
    nave: (cual: number) =>
      de(
        `nave${cual % CASCOS.length}`,
        () => CAJA_DE_NAVE,
        (ctx) => dibujarNave(ctx, cual),
      ),
    destruir(): void {
      for (const { e } of hechas.values()) soltarHoja(e);
      hechas.clear();
    },
  };
}
