/* What everything that stands throws on the ground. */
import type { Cosa } from '../cosas';
import { sombraDeCasa } from '../dibujos/casa';
import { DIBUJO_DE_OBRA } from '../dibujos/obras';
import { sombraDePlanta } from '../dibujos/plantas';
import { sombraDePuente } from '../dibujos/puente';
import { SX, SY, ovalo } from '../dibujos/solido';
import { crearHoja, estampar, poner, soltarHoja, type Estampa } from '../lienzo';
import { LADO, X0 } from '../pasto/pedazo';
import type { Caja, Especie, Lienzo } from '../tipos';

/** How many pixels a unit has here: a shadow has no sharp edges. */
export const ESCALA_DE_SOMBRA = 0.32;
const COLOR = '#1b2a5e',
  CAJA: Caja = [-70, -50, 150, 110];

export function crearSombras() {
  const S = ESCALA_DE_SOMBRA,
    hoja = crearHoja(LADO * S, LADO * S),
    { ctx } = hoja,
    dePlanta = new Map<Especie, Estampa>();
  const pintar = (c: Lienzo, dibujar: (c: Lienzo) => void): void => {
    c.fillStyle = c.strokeStyle = COLOR;
    dibujar(c);
  };
  /** There are hundreds of plants and only a few kinds. */
  function planta(que: Especie): Estampa {
    let e = dePlanta.get(que);
    if (!e) {
      e = estampar(CAJA, 2 * S, (c) => pintar(c, (d) => sombraDePlanta(d, que)));
      dePlanta.set(que, e);
    }
    return e;
  }
  function una(o: Cosa): void {
    switch (o.tipo) {
      case 'casa':
        return sombraDeCasa(ctx, o.casa);
      case 'obra':
        return DIBUJO_DE_OBRA[o.obra.id].sombra(ctx);
      case 'puente':
        return sombraDePuente(ctx, o.puente);
      case 'planta':
        return poner(ctx, planta(o.que));
      case 'fuente':
        ovalo(ctx, 9, 5, 42);
        return ctx.fill();
      case 'farol':
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(46 * SX, 46 * SY);
        ctx.stroke();
        ovalo(ctx, 0, 1, 9);
        return ctx.fill();
    }
  }
  return {
    tela: hoja.tela,
    /** `crece` says how big each thing is already. */
    pintar(cosas: readonly Cosa[], crece: (o: Cosa) => number): void {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, hoja.tela.width, hoja.tela.height);
      for (const o of cosas) {
        const e = o.e * crece(o);
        if (e <= 0.02 || (o.tipo === 'puente' && o.parte === 'delante')) continue;
        ctx.setTransform(S * e, 0, 0, S * e, (o.x - X0) * S, (o.sy - X0) * S);
        ctx.fillStyle = ctx.strokeStyle = COLOR;
        una(o);
      }
    },
    destruir(): void {
      soltarHoja(hoja);
      dePlanta.forEach(soltarHoja);
    },
  };
}
