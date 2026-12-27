/* The page that lies down, on its block of pages and its cover, with what is printed on it. */
import { TEXTS } from '../texts';
import { P0, tam } from './camara';
import { capa, redondel, trazar, type Capa } from './hoja';
import { CHATO, FIJAS, PAGINA, PAGINA_H, orilla } from './pagina';
import type { TallerDePapel } from './papel';
import type { Lienzo } from './tipos';

const { ancho: W, fondo: D } = PAGINA,
  A = W / 2,
  H = PAGINA_H;
const TINTA_SEPIA = 'rgba(150, 104, 58, .55)',
  BORDE = 'rgba(94, 62, 70, .55)';
const letra = (px: number): string => `italic 600 ${px}px Georgia, 'Times New Roman', serif`;

export function pintarPagina(e: number, { conGrano }: TallerDePapel): Capa {
  const [x, y] = P0(A + 46, 0, H - 60),
    arriba = P0(0, D, H)[1];
  return capa([-x - 30, arriba - 4, x * 2 + 60, y - arriba + 60], e, (g) => {
    g.lineJoin = 'round';
    tapaYHojas(g);
    contorno(g, 0, 0);
    g.lineWidth = 2;
    g.strokeStyle = BORDE;
    g.stroke();
    g.fillStyle = '#f8edd6';
    g.fill();
    g.save();
    g.clip();
    // The page goes down to its fold: it is darker there.
    for (const [z, alfa] of [
      [1140, 0.05],
      [1195, 0.07],
      [1238, 0.1],
    ]) {
      g.fillStyle = `rgba(70, 36, 84, ${alfa})`;
      g.fillRect(-1600, arriba - 10, 3200, P0(0, z, H)[1] - arriba + 10);
    }
    marco(g);
    orbitas(g);
    nombres(g);
    g.restore();
    conGrano(g);
    for (const lado of [-1, 1]) esquina(g, lado);
  });
}

/** The shape of the page, m units wider and dy lower. */
function contorno(g: Lienzo, m: number, dy: number): void {
  const p = (x: number, z: number): [number, number] => {
      const [u, v] = P0(x, z, H);
      return [u, v + dy];
    },
    [a, frente] = [A + m, -m * 0.6],
    abajo = p(0, frente)[1];
  g.beginPath();
  g.moveTo(...p(-a, D));
  g.lineTo(...p(a, D));
  g.lineTo(...p(a, 60));
  g.quadraticCurveTo(...p(a, frente), ...p(a - 60, frente));
  g.quadraticCurveTo(0, abajo + 16, ...p(60 - a, frente));
  g.quadraticCurveTo(...p(-a, frente), ...p(-a, 60));
  g.closePath();
}
function tapaYHojas(g: Lienzo): void {
  contorno(g, 34, 62);
  g.fillStyle = '#3d1f45';
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = '#1c1030';
  g.stroke();
  contorno(g, 34, 50);
  g.fillStyle = '#6d3563';
  g.fill();
  contorno(g, 28, 50);
  g.strokeStyle = '#a9628f';
  g.lineWidth = 2;
  g.stroke();
  for (let k = 0; k < 13; k++) {
    contorno(g, k % 3 ? 0 : 3, 48 - k * 4);
    g.fillStyle = ['#d8c5a2', '#f4e8cf', '#e6d6b6'][k % 3];
    g.fill();
  }
}
function marco(g: Lienzo): void {
  g.strokeStyle = TINTA_SEPIA;
  for (const [m, ancho] of [
    [26, 4],
    [36, 1.6],
  ]) {
    g.lineWidth = ancho;
    g.beginPath();
    for (const [x, z] of [
      [m - A, D + 40],
      [m - A, m],
      [A - m, m],
      [A - m, D + 40],
    ])
      g.lineTo(...P0(x, z, H));
    g.stroke();
  }
}
/** A small planet with its orbits in each corner, and the outline of ours. */
function orbitas(g: Lienzo): void {
  for (const [x, z, color] of [
    [-1165, 1085, '#f2c27a'],
    [1165, 1085, '#c9b6ea'],
    [-1170, 110, '#c9b6ea'],
    [1180, 100, '#f2c27a'],
  ] as const) {
    g.lineWidth = 2;
    g.setLineDash([7, 8]);
    for (const r of [62, 102]) {
      redondel(g, x, z, H, r);
      g.stroke();
    }
    g.setLineDash([]);
    redondel(g, x, z, H, 30);
    g.fillStyle = color;
    g.fill();
    g.stroke();
    redondel(g, x - Math.sign(x) * 70, z, H, 9);
    g.fillStyle = '#f29cbf';
    g.fill();
  }
  g.setLineDash([3, 9]);
  g.lineCap = 'round';
  g.lineWidth = 3;
  trazar(g, P0, [orilla(2)], H);
  g.stroke();
  g.setLineDash([]);
}
/** Where each building goes, and the sentence of the book. */
function nombres(g: Lienzo): void {
  const escribir = (texto: string, x: number, z: number, dy: number, px: number, s: number) => {
    const [u, v] = P0(x, z, H);
    g.save();
    g.translate(u, v + dy);
    g.scale(s, s * 0.73);
    g.font = letra(px);
    g.fillText(texto, 0, 0);
    g.restore();
  };
  g.fillStyle = 'rgba(122, 78, 60, .8)';
  g.textAlign = 'center';
  g.lineWidth = 2.4;
  g.setLineDash([3, 8]);
  for (const o of FIJAS) {
    redondel(g, o.x, o.z, H, o.r, CHATO);
    g.stroke();
    escribir(TEXTS.page[o.id], o.x, o.z, 8, 34, tam(o.z));
  }
  g.setLineDash([]);
  escribir(TEXTS.page.motto, -770, 44, 0, 29, 1);
}
/** A front corner lifts: the next page is seen below, and the back of this one. */
function esquina(g: Lienzo, lado: number): void {
  const p = (x: number, z: number, h = 0) => P0(lado * (A - x), z, H + h),
    a = p(170, -3),
    b = p(0, 150);
  g.beginPath();
  g.moveTo(...a);
  g.lineTo(...p(56, -3));
  g.quadraticCurveTo(...p(0, -4), ...p(0, 56));
  g.lineTo(...b);
  g.closePath();
  g.fillStyle = '#e4d3b2';
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = BORDE;
  g.stroke();

  g.beginPath();
  g.moveTo(...a);
  g.quadraticCurveTo(...p(70, 26), ...p(34, 34));
  g.quadraticCurveTo(...p(22, 90), ...b);
  g.quadraticCurveTo(...p(96, 90), ...a);
  g.closePath();
  g.fillStyle = 'rgba(34, 21, 63, .18)';
  g.fill();

  g.beginPath();
  g.moveTo(...a);
  g.quadraticCurveTo(...p(150, 52, 26), ...p(122, 104, 40));
  g.quadraticCurveTo(...p(58, 132, 30), ...b);
  g.quadraticCurveTo(...p(62, 62, 20), ...a);
  g.closePath();
  g.lineWidth = 2.6;
  g.strokeStyle = 'rgba(94, 62, 70, .75)';
  g.stroke();
  g.fillStyle = '#fffaf0';
  g.fill();
  g.save();
  g.clip();
  g.beginPath();
  g.moveTo(...a);
  g.quadraticCurveTo(...p(112, 70, 24), ...b);
  g.lineTo(...p(0, 0));
  g.closePath();
  g.fillStyle = '#e6d6b8';
  g.fill();
  g.restore();
}
