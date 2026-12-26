/* The houses with corners: the one with a roof of crystal and the workshop with a striped awning. */
import { TINTA, poligono } from '../../../../drawings/pincel';
import { PISO, ZOCALO, fondoDe } from '../porte';
import type { Casa, Estilo, Lienzo, Punto } from '../tipos';
import { MADERA, puerta, ventana, type Pieza } from './pared';
import { caja, cara, enPared, enSombra, girar, type Proyector } from './solido';
import { chimenea, techoDeGema, techoDeTaller } from './techos';

const PAREDES: Readonly<Record<Exclude<Estilo, 'hongo'>, string>> = {
  gema: '#fdeedd',
  taller: '#e2f1ea',
};
const en = ([x, y]: Punto, dibujar: (ctx: Lienzo) => void): Pieza => ({ x, y, dibujar });

export function piezasDeCaja({ id, ancho, pisos, estilo, giro }: Casa): readonly Pieza[] {
  const P = girar(giro),
    fondo = fondoDe(ancho),
    a = ancho / 2,
    b = fondo / 2,
    gema = estilo !== 'taller',
    color = PAREDES[gema ? 'gema' : 'taller'],
    alero = ZOCALO + pisos * PISO;
  const piezas: Pieza[] = [
    en([0, 0], (ctx) => {
      const piedra = '#cdb892';
      caja(ctx, P, [-a - 8, a + 8], [-b - 8, b + 8], [0, ZOCALO], piedra, 2.4, '#dccaa6');
      caja(ctx, P, [-17, 17], [b + 8, b + 22], [0, 5], piedra, 2.2, '#e4d5b5');
    }),
  ];
  for (let piso = 0; piso < pisos; piso++)
    piezas.push(...pisoDe(P, a, b, piso, color, gema ? 'gema' : 'taller'));
  piezas.push(
    ...(gema
      ? techoDeGema(P, a + 13, b + 13, alero - 5, 40 + ancho * 0.17, id)
      : techoDeTaller(P, a + 12, b + 14, alero, 26 + ancho * 0.16, color, a, b)),
    chimenea(P, [ancho * 0.27, -fondo * 0.2, alero + (gema ? 24 : 12)], gema ? 40 : 34),
  );
  return piezas;
}

function pisoDe(
  P: Proyector,
  a: number,
  b: number,
  piso: number,
  color: string,
  estilo: Estilo,
): readonly Pieza[] {
  const z = ZOCALO + piso * PISO,
    medio = z + PISO / 2,
    lado = P.s > 0 ? 1 : -1,
    deLado = Math.abs(P.s) > 0.04,
    luzDeFrente = P.luz(0, 1, 0),
    luzDeLado = P.luz(lado, 0, 0),
    piezas: Pieza[] = [];
  if (deLado) {
    const cuantas = Math.max(1, Math.round((b * 2) / 52)),
      cada = (b * 2) / cuantas,
      x = lado * a;
    piezas.push(
      en(P(x, 0, medio), (ctx) => {
        const muro = [P(x, -b, z), P(x, b, z), P(x, b, z + PISO), P(x, -b, z + PISO)];
        cara(ctx, muro, enSombra(color, luzDeLado));
        for (let k = 0; k < cuantas; k++)
          enPared(ctx, P, [x, -b + cada * (k + 0.5), z], [0, -lado], (c) => ventana(c, estilo));
      }),
    );
  }
  // An odd number of columns: the door is in the middle.
  const columnas = Math.max(2, Math.round(a / 23)) | 1,
    w = (a * 2) / columnas;
  for (let k = 0; k < columnas; k++) {
    const x0 = -a + w * k,
      x1 = x0 + w,
      bordes = [...(k === 0 ? [x0] : []), ...(k === columnas - 1 ? [x1] : [])];
    piezas.push(
      en(P(x0 + w / 2, b, medio), (ctx) => {
        // A hair wider: between two pieces of wall the light came through.
        const franja = (desde: number): Punto[] => [
          P(x0 - 0.4, b, desde),
          P(x1 + 0.4, b, desde),
          P(x1 + 0.4, b, z + PISO),
          P(x0 - 0.4, b, z + PISO),
        ];
        poligono(ctx, franja(z));
        ctx.fillStyle = enSombra(color, luzDeFrente + 0.14);
        ctx.fill();
        poligono(ctx, franja(z + PISO - 11));
        ctx.fillStyle = 'rgba(84,54,95,.26)';
        ctx.fill();
        ctx.strokeStyle = TINTA;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const x of bordes) {
          ctx.moveTo(...P(x, b, z));
          ctx.lineTo(...P(x, b, z + PISO));
        }
        ctx.stroke();
        enPared(ctx, P, [x0 + w / 2, b, z], [1, 0], (c) =>
          (piso === 0 && k === columnas >> 1 ? puerta : ventana)(c, estilo),
        );
      }),
    );
  }
  if (piso > 0)
    piezas.push(
      en(P(0, b, medio), (ctx) => {
        const v = 3.5,
          x = lado * (a + v),
          viga = (de: Punto, hasta: Punto): Punto[] => [
            P(...de, z - v),
            P(...hasta, z - v),
            P(...hasta, z + v),
            P(...de, z + v),
          ];
        if (deLado) cara(ctx, viga([x, -b], [x, b + v]), enSombra(MADERA, luzDeLado), 2);
        cara(ctx, viga([-a - v, b + v], [a + v, b + v]), enSombra(MADERA, luzDeFrente + 0.2), 2);
      }),
    );
  return piezas;
}
