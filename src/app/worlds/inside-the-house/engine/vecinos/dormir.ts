/* Asleep: the only thing that is done lying down, so it has its own drawing, over the bed. */
import { TINTA } from '../../../../drawings/pincel';
import { dibujarVarado } from '../../../../drawings/gente';
import { TELAS } from '../colores';
import { enPiso } from '../proyeccion';
import type { Cosa, Estilo, Lienzo } from '../tipos';
import { conDibujo, estrella, linea } from '../trazos';
import { pintarParpados } from './hacer';

/** How high the mattress is, and how deep in it they sleep. */
const COLCHON = 32,
  ADENTRO = 27;

export function pintarDormido(
  ctx: Lienzo,
  cama: Cosa,
  estilo: Estilo,
  cual: number,
  t: number,
): void {
  /** The pillow is always at the side that is farther from the middle of the house. */
  const u = cama.x > 0 ? -1 : 1,
    respira = Math.sin(t * 1.5);
  enPiso(ctx, cama.piso).plano(cama.x, COLCHON, cama.z + ADENTRO, (c) => {
    c.save();
    c.scale(u, 1);
    acostada(c, cual, respira);
    manta(c, estilo, respira);
    c.restore();
    suenos(c, u, t);
  });
}
/** The ship on its side: what goes under the blanket is not painted. */
function acostada(c: Lienzo, cual: number, respira: number): void {
  // At this moment of its own clock it neither goes up nor down.
  const quieta = -cual / 2;
  c.save();
  c.beginPath();
  c.rect(-60, -70, 52, 90);
  c.clip();
  c.translate(-13, -13);
  c.rotate(-Math.PI / 2);
  c.scale(1.08, 1.08 + respira * 0.012);
  c.translate(0, 14);
  c.save();
  dibujarVarado(c, cual, quieta, { mira: 0, fuego: 0 });
  c.restore();
  pintarParpados(c, cual, quieta);
  c.restore();
}
function manta(c: Lienzo, estilo: Estilo, respira: number): void {
  const tela = TELAS[estilo];
  const bulto = (): void => {
    c.beginPath();
    c.moveTo(-14, 6);
    c.bezierCurveTo(-17, -20 - respira, -6, -26 - respira * 1.5, 6, -20 - respira);
    c.bezierCurveTo(22, -15, 30, 2, 48, 6);
    c.closePath();
  };
  conDibujo(c, bulto, tela.fuerte, 1.9, () => {
    c.fillStyle = tela.clara;
    c.fillRect(-20, -40, 14, 60);
    estrella(c, 4, -10, 5, tela.clara);
    estrella(c, 18, -5, 5, tela.clara);
    estrella(c, 32, 1, 5, tela.clara);
  });
}
/** A Z, and another one, that go up and away. */
function suenos(c: Lienzo, u: number, t: number): void {
  for (let k = 0; k < 3; k++) {
    const f = (t * 0.28 + k / 3) % 1,
      s = 2 + f * 3,
      x = u * (-30 + f * 20 + Math.sin(f * 7) * 4),
      y = -34 - f * 46;
    c.globalAlpha = Math.sin(f * Math.PI);
    for (const [ancho, color] of [
      [4.6, TINTA],
      [2.4, '#fff6e6'],
    ] as const)
      linea(c, color, ancho, [x - s, y - s], [x + s, y - s], [x - s, y + s], [x + s, y + s]);
  }
  c.globalAlpha = 1;
}
