/*
 * The ground is one big painting in four layers: earth, paths, water and grass. It is only painted where
 * something changed, and since every stroke has its chance from its place, the new piece fits in the old one.
 */
import { TAU } from '../../../../drawings/pincel';
import { crearHoja, soltarHoja } from '../lienzo';
import { azar } from '../numeros';
import { CZ, NIVEL, R, TECHO } from '../suelo';
import type { Caja, Lienzo } from '../tipos';
import { pintarAgua, type Orillas } from './capa-agua';
import { pintarCaminos, type Caminos } from './capa-caminos';
import { pintarTierra } from './capa-tierra';
import { crearPinceles, type Pinceles } from './matas';
import { LADO, X0, type Pedazo } from './pedazo';
import { CORTA, NADA, type Matas, type Prado, type Suelo } from './prado';
import { LARGO } from './tintas';

/** How far from its foot a tuft gets: up and, when it falls over an edge, to any side. If not, the rest is close to it. */
const LARGO_DE_MATA = 41,
  /** In pixels: a bigger canvas is not kept for the next time. */
  SOBRA = 4e6,
  A_LOS_LADOS = 32,
  AL_PIE = 8;

/** Everything that the ground shows. */
export interface PorPintar extends Suelo, Caminos {
  readonly orillas: Orillas | null;
}

/** The flower of a tuft, on top of its blades. */
export function ponerFlor(
  ctx: Lienzo,
  { X, Y, matas }: Prado,
  pinceles: Pinceles,
  k: number,
  { Z, clase, talla, flor }: Matas = matas,
): void {
  const alto = clase[k] === CORTA ? 6 : 15 * talla[k];
  pinceles.flor(
    ctx,
    X[k],
    Y[k] - Z[k] * CZ - alto,
    flor[k],
    azar(k, 15) > 0.5,
    0.8 + azar(k, 16) * 0.45,
  );
}

export type Pintura = ReturnType<typeof crearPintura>;
/** `S` is how many pixels each unit has. */
export function crearPintura(S: number, prado: Prado) {
  const hoja = crearHoja(LADO * S, LADO * S),
    /** What is painted again waits here until all of it is ready. */
    aparte = crearHoja(1, 1),
    { tela } = hoja,
    pinceles = crearPinceles(S),
    /** The tufts of what waits there, and which ones they are: the wind moves the ones that are seen. */
    esperan = new Set<number>();
  let matasAparte: Matas | null = null,
    /** The room of what waits: another one is another batch, and the one before was left. */
    lugar: Caja | null = null;

  /** A box in whole pixels: between two pieces no line is left. */
  function enPixeles([ax, ay, bx, by]: Caja): readonly [number, number, number, number] {
    const pixel = (x: number): number =>
        Math.min(tela.width, Math.max(0, Math.round((x - X0) * S))),
      px = pixel(ax),
      py = pixel(ay);
    return [px, py, pixel(bx) - px, pixel(by) - py];
  }

  function pintarPasto(
    ctx: Lienzo,
    suelo: Suelo,
    { caja: [x0, y0, x1, y1] }: Pedazo,
    boceto: boolean,
    matas: Matas,
  ): void {
    const { X, Y, variante } = prado,
      { Z, clase, tono, flujo, talla, giro, flor } = matas,
      [desde, hasta] = prado.entre(
        y0 - LARGO_DE_MATA + NIVEL * CZ,
        y1 + LARGO_DE_MATA + TECHO * CZ,
      );
    for (let k = desde; k < hasta; k++) {
      const x = X[k];
      if (x < x0 - LARGO_DE_MATA || x > x1 + LARGO_DE_MATA) continue;
      prado.mirar(k, suelo, matas);
      if (matas === matasAparte) esperan.add(k);
      if (clase[k] === NADA || (boceto && k & 1)) continue;
      const y = Y[k] - Z[k] * CZ;
      if (y > y1 + LARGO_DE_MATA || y < y0 - (giro[k] ? LARGO_DE_MATA : AL_PIE)) continue;
      if (!giro[k] && (x < x0 - A_LOS_LADOS || x > x1 + A_LOS_LADOS)) continue;
      const e = talla[k] * (boceto ? 1.24 : 1),
        corta = clase[k] === CORTA;
      if (giro[k]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(giro[k]);
        pinceles.mata(ctx, 0, 0, corta, tono[k], variante[k], flujo[k], e);
        ctx.restore();
      } else pinceles.mata(ctx, x, y, corta, tono[k], variante[k], flujo[k], e);
      if (flor[k] >= 0) ponerFlor(ctx, prado, pinceles, k, matas);
    }
  }

  /** Where (0, 0) of the canvas is, in pixels of the whole ground. */
  function pintarEn(
    ctx: Lienzo,
    [ox, oy]: readonly [number, number],
    que: PorPintar,
    donde: Caja,
    boceto: boolean,
    matas = prado.matas,
  ): void {
    const [px, py, pw, ph] = enPixeles(donde);
    if (pw <= 0 || ph <= 0) return;
    const caja: Caja = [X0 + px / S, X0 + py / S, X0 + (px + pw) / S, X0 + (py + ph) / S],
      [x0, y0, x1, y1] = caja,
      pedazo: Pedazo = {
        caja,
        toca: (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m,
      };
    ctx.setTransform(1, 0, 0, 1, -ox, -oy);
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();
    ctx.clearRect(px, py, pw, ph);
    ctx.setTransform(S, 0, 0, S, -X0 * S - ox, -X0 * S - oy);
    ctx.fillStyle = LARGO[1];
    ctx.beginPath();
    ctx.arc(0, 0, R - 5, 0, TAU);
    ctx.fill();
    pintarTierra(ctx, pinceles, que, pedazo);
    pintarCaminos(ctx, pinceles, que, pedazo);
    if (que.orillas) pintarAgua(ctx, que.orillas, que.z, pedazo);
    pintarPasto(ctx, que, pedazo, boceto, matas);
    ctx.restore();
  }

  return {
    tela,
    S,
    pinceles,
    /** With `boceto`, half of the tufts and a bit bigger: it is what is seen while the ground is pulled. */
    pintar(que: PorPintar, caja: Caja, boceto = false): void {
      pintarEn(hoja.ctx, [0, 0], que, caja, boceto);
    },
    /** The same, but nobody sees it until `pasar`. In `todo` is everything that goes there at the same time. */
    pintarAparte(que: PorPintar, caja: Caja, todo: Caja): void {
      const [px, py, pw, ph] = enPixeles(todo);
      if (lugar !== todo) esperan.clear();
      lugar = todo;
      matasAparte ??= prado.aparte();
      if (aparte.tela.width < pw) aparte.tela.width = pw;
      if (aparte.tela.height < ph) aparte.tela.height = ph;
      pintarEn(aparte.ctx, [px, py], que, caja, false, matasAparte);
    },
    pasar(cajas: readonly Caja[], todo: Caja): void {
      const [ox, oy] = enPixeles(todo),
        { ctx } = hoja;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (const caja of cajas) {
        const [px, py, pw, ph] = enPixeles(caja);
        ctx.clearRect(px, py, pw, ph);
        ctx.drawImage(aparte.tela, px - ox, py - oy, pw, ph, px, py, pw, ph);
      }
      if (esperan.size) prado.mostrar(esperan, matasAparte!);
      esperan.clear();
      // One path from side to side needs as much memory as all the ground, and the next one is a few squares.
      if (aparte.tela.width * aparte.tela.height > SOBRA)
        aparte.tela.width = aparte.tela.height = 1;
    },
    destruir(): void {
      soltarHoja(hoja);
      soltarHoja(aparte);
      pinceles.destruir();
    },
  };
}
