/*
 * The lens of a miniature: small copies of the picture, out of focus, over what is near and what is far. There
 * are two, a bit blurred and then a lot: with only one, the sharp and the blurred are seen at once.
 */
import { limitar } from '../../../../drawings/azar';
import { mez } from '../numeros';
import { crearHoja, soltarHoja } from '../lienzo';
import type { Lienzo } from '../tipos';

/** How much smaller each copy is, how far from the focus it begins, how soon it is whole and how it blurs. */
const LENTES = [
  { parte: 2, desde: 0.335, borde: 0.05, pasos: [0.9] },
  { parte: 5, desde: 0.385, borde: 0.13, pasos: [2.2, 1.2] },
] as const;
/** What blurs a copy: itself nine times, each one a step away, and how much each one counts. */
const TOQUES = [
  [0, 0, 4],
  [1, 0, 2],
  [-1, 0, 2],
  [0, 1, 2],
  [0, -1, 2],
  [1, 1, 1],
  [-1, 1, 1],
  [1, -1, 1],
  [-1, -1, 1],
] as const;
/** How much more is sharp with a tool in the hand. */
const ABRE = 0.13;

export function crearLente(tela: HTMLCanvasElement) {
  const lentes = LENTES.map((l) => {
    const capa = document.createElement('canvas');
    capa.style.pointerEvents = 'none';
    // One for each step, that is never seen: a canvas that is drawn on itself has to be copied every time.
    return { ...l, capa, ctx: capa.getContext('2d')!, pasadas: l.pasos.map(() => crearHoja(1, 1)) };
  });
  /** Where it is sharp, from 0 at the top to 1, and how much more it is open. What is reached little by little. */
  const ahora = { foco: 0.475, abre: 0 },
    meta = { foco: 0.475, abre: 0 };

  /** The same picture on another canvas, blurred. */
  function difuminar(ctx: Lienzo, de: HTMLCanvasElement, paso: number): void {
    let van = 0;
    ctx.globalCompositeOperation = 'copy';
    for (const [x, y, pesa] of TOQUES) {
      van += pesa;
      ctx.globalAlpha = pesa / van;
      ctx.drawImage(de, x * paso, y * paso);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  /** Only the top and the bottom stay, and they come in little by little. */
  function recortar(ctx: Lienzo, h: number, desde: number, borde: number): void {
    const { foco, abre } = ahora,
      nitido = desde + abre * ABRE,
      g = ctx.createLinearGradient(0, 0, 0, h),
      paso = (donde: number, cuanto: number): void =>
        g.addColorStop(limitar(donde, 0, 1), `rgba(0,0,0,${limitar(cuanto, 0, 1)})`);
    paso(0, (foco - nitido) / borde);
    if (foco - nitido - borde > 0) paso(foco - nitido - borde, 1);
    paso(foco - nitido, 0);
    paso(foco + nitido, 0);
    if (foco + nitido + borde < 1) paso(foco + nitido + borde, 1);
    paso(1, (1 - foco - nitido) / borde);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ctx.canvas.width, h);
  }

  return {
    capas: lentes.map((l) => l.capa),
    medir(dpr: number): void {
      for (const { capa, parte, pasadas } of lentes)
        for (const una of [capa, ...pasadas.map((p) => p.tela)]) {
          una.width = Math.ceil(tela.width / parte / Math.sqrt(dpr));
          una.height = Math.ceil(tela.height / parte / Math.sqrt(dpr));
        }
    },
    /** The focus goes where the hand is: `y` from 0 at the top to 1. */
    enfocar(y: number): void {
      meta.foco = limitar(y, 0.36, 0.64);
    },
    abrir(si: boolean): void {
      meta.abre = si ? 1 : 0;
    },
    pintar(dt: number): void {
      ahora.foco = mez(ahora.foco, meta.foco, Math.min(1, dt * 2.6));
      ahora.abre = mez(ahora.abre, meta.abre, Math.min(1, dt * 3));
      // Each one is taken from the one before: the big picture is read only once.
      let grande = tela;
      for (const { capa, ctx, desde, borde, pasos, pasadas } of lentes) {
        const { width: w, height: h } = capa,
          [primera] = pasadas;
        primera.ctx.globalCompositeOperation = 'copy';
        primera.ctx.globalAlpha = 1;
        primera.ctx.drawImage(grande, 0, 0, w, h);
        grande = primera.tela;
        pasos.forEach((paso, k) => difuminar(pasadas[k + 1]?.ctx ?? ctx, pasadas[k].tela, paso));
        recortar(ctx, h, desde, borde);
      }
    },
    destruir(): void {
      for (const { pasadas } of lentes) pasadas.forEach(soltarHoja);
    },
  };
}
