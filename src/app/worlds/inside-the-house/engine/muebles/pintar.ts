/* Every piece, by its name. */
import { D, cielorraso } from '../casa';
import { TAMANOS, esVentana } from '../catalogo';
import type { Hogar } from '../mundo';
import { enPiso } from '../proyeccion';
import type { Cosa, Lienzo, Tipo } from '../tipos';
import { pintarVentana } from '../cuarto/ventana';
import { ADORNOS } from './adornos';
import { COMER } from './comer';
import { DESCANSAR } from './descansar';
import { GUARDAR } from './guardar';
import { LUCES } from './luces';
import type { Aspecto, Pintores } from './piezas';
import { PLANTAS } from './plantas';
import { TRABAJAR } from './trabajar';

const PINTA: Pintores = {
  ...ADORNOS,
  ...COMER,
  ...DESCANSAR,
  ...GUARDAR,
  ...LUCES,
  ...PLANTAS,
  ...TRABAJAR,
};
const COMO_NUEVA: Aspecto = {
  estilo: 'gema',
  giro: 'frente',
  flor: true,
  puesta: false,
  cielo: 150,
};

/** Any piece, in its place in the room. */
export function pintarPieza(ctx: Lienzo, m: Cosa, e: Aspecto): void {
  const v = enPiso(ctx, m.piso);
  if (esVentana(m)) v.plano(0, 0, D, (c) => pintarVentana(c, m, e.estilo));
  else PINTA[m.tipo]?.(ctx, v, m, e);
}
/** How a piece looks in this house, with what there is around it. */
export const aspectoDe = (hogar: Hogar, m: Cosa): Aspecto => ({
  estilo: hogar.casa().estilo,
  giro: hogar.sillas().get(m.id) ?? 'frente',
  flor: hogar.flores().has(m.id),
  puesta: hogar.nombres()[m.piso] === 'cocina',
  cielo: cielorraso(hogar.casa(), m.piso, m.x),
});

/** The ones that look better with another turn of the dice. */
const DADO: Partial<Record<Tipo, number>> = { planta: 3, estante: 4, cuadro: 5 };
const ANCHO = 68,
  ALTO = 50;
/** The picture of a piece in the drawer. */
export function pintarEnElCajon(ctx: Lienzo, tipo: Tipo): void {
  const { w, d, h, va } = TAMANOS[tipo],
    m: Cosa = { id: DADO[tipo] ?? 7, casa: 'gema', piso: 0, tipo, x: 0, y: 60, z: 0 },
    v = enPiso(ctx, 0),
    alto = (va === 'plana' ? 34 : h + d * 0.32) + 8,
    e = Math.min(60 / (w + 14), 45 / alto, 0.85);
  const pie = {
    suelo: () => v.P(0, 0, 0),
    plana: () => v.P(0, 0, 0),
    pared: () => v.P(0, 60 - h / 2, D),
    techo: () => v.P(0, 76, 14),
  }[va]();
  ctx.translate(ANCHO / 2, ALTO - 3 - pie[1] * e);
  ctx.scale(e, e);
  pintarPieza(ctx, m, COMO_NUEVA);
}
