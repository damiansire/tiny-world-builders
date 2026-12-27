/* Everything that does not move, from the farthest to the nearest: it is stamped, and never drawn again. */
import { limitar } from '../../../drawings/azar';
import { TAU, TINTA } from '../../../drawings/pincel';
import { tam, type Camara } from './camara';
import { MARCO } from './cielo';
import { COLGANTES } from './espacio';
import type { Giro } from './giro';
import { SUELO, type Capa } from './hoja';
import type { Horno } from './horno';
import { PAGINA, PAGINA_H, planeta } from './pagina';
import type { TallerDePapel } from './papel';
import type { DePie } from './piezas';
import type { Pintor } from './pintar-piezas';
import type { Recortes } from './recortes';
import type { Lienzo } from './tipos';

const D = PAGINA.fondo;

export function crearFondo(
  camara: Camara,
  horno: Horno,
  giro: Giro,
  pintor: Pintor,
  recortes: Recortes,
  { listo }: TallerDePapel,
) {
  const { cam, pr, enPlano } = camara;

  function colgantes(c: Lienzo): void {
    const dpr = camara.dpr();
    for (const o of COLGANTES) {
      const [X, Y] = pr(o.x, o.z, o.h),
        s = tam(o.z) * cam.Z,
        r = listo(recortes.colgante(o)),
        media = r.caja[2] * s;
      if (X + media < -60 || X - media > camara.ancho() + 60) continue;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.strokeStyle = 'rgba(255, 246, 228, .4)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(X, -4);
      c.lineTo(X, Y);
      c.stroke();
      c.setTransform(s * dpr, 0, 0, s * dpr, X * dpr, Y * dpr);
      c.drawImage(r.frente, ...r.caja);
    }
  }
  /** The first layer has the frame of the page. The others are only seen through it. */
  function noche(c: Lienzo): void {
    const dpr = camara.dpr(),
      k = cam.Z * dpr,
      X = dpr * (camara.ancho() / 2 - cam.Z * cam.x * tam(D)),
      Y = dpr * cam.base;
    c.save();
    horno.cielo().forEach(({ img, caja, corre }, n) => {
      if (n === 1) {
        c.setTransform(k, 0, 0, k, X, Y);
        c.beginPath();
        c.rect(...MARCO);
        c.clip();
      }
      c.setTransform(k, 0, 0, k, X + limitar(cam.x * corre, -46, 46) * k, Y);
      c.drawImage(img, ...caja);
    });
    c.restore();
  }
  function pegar(c: Lienzo, { img, caja }: Capa, h: number, pintada = h): void {
    enPlano(c, h, pintada);
    c.drawImage(img, ...caja);
  }
  function suelo(c: Lienzo, orden: readonly DePie[], rollo: number | null): void {
    const dpr = camara.dpr();
    c.save();
    if (rollo) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.beginPath();
      c.rect(0, -10, camara.ancho(), pr(0, rollo, PAGINA_H)[1] + 10);
      c.clip();
    }
    for (const q of horno.suelo()) {
      pegar(c, q, giro.alto(q.h, q.z), q.h);
      if (q.nivel === null) continue;
      // The hill that hides its feet hides its shadow too.
      for (const d of orden)
        if (d.delante.length && !d.anim && d.p.nivel === q.nivel) pintor.sombra(c, d);
    }
    // Before the roll, or what is still low throws its shadow on it.
    for (const d of orden) if (!d.anim && !d.delante.length) pintor.sombra(c, d);
    c.restore();
  }

  return (c: Lienzo, orden: readonly DePie[]): void => {
    const libro = horno.libro(),
      tinta = horno.tinta(),
      espacio = horno.espacio(),
      rollo = giro.rollo();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (espacio) c.drawImage(espacio, 0, 0);
    if (!libro) return;
    colgantes(c);
    noche(c);
    pegar(c, libro, PAGINA_H);
    if (rollo !== null && tinta) pegar(c, tinta, PAGINA_H);
    if (giro.plano()) return;
    if (rollo === null || rollo < D) {
      suelo(c, orden, rollo);
      if (rollo) pintarRollo(c, camara, rollo);
    }
  };
}

/** The part of the ground that is still rolled: as wide as the planet is there. */
function pintarRollo(c: Lienzo, { cam, pr, dpr }: Camara, z: number): void {
  let media = 0;
  while (planeta(media, z) > 0) media += 8;
  if (media < 40) return;
  const [x0, y] = pr(-media - 30, z, PAGINA_H),
    [x1] = pr(media + 30, z, PAGINA_H),
    ancho = x1 - x0,
    r = (13 + 26 * (z / D)) * cam.Z;
  c.setTransform(dpr(), 0, 0, dpr(), 0, 0);
  c.fillStyle = 'rgba(34, 21, 63, .24)';
  c.beginPath();
  c.roundRect(x0 + 8, y - r * 0.4, ancho + 6, r * 2.1, r);
  c.fill();
  c.lineWidth = 3 * cam.Z;
  c.strokeStyle = TINTA;
  c.beginPath();
  c.roundRect(x0, y - r * 1.5, ancho, r * 2, r);
  c.stroke();
  for (const [de, a, color] of [
    [0, 1, '#cdb893'],
    [0.02, 0.82, '#efe0c2'],
    [0.08, 0.46, '#fffaf0'],
  ] as const) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x0, y + r * (2 * de - 1.5), ancho, r * 2 * (a - de), r * Math.min(1, a - de));
    c.fill();
  }
  for (const x of [x0 + r * 0.9, x1 - r * 0.9]) {
    c.fillStyle = SUELO[0][0];
    c.strokeStyle = '#8a6f55';
    c.lineWidth = 1.6 * cam.Z;
    c.beginPath();
    c.ellipse(x, y - r * 0.5, r * 0.55, r * 0.86, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.beginPath();
    for (let a = 0; a < 12; a += 0.4)
      c.lineTo(x + Math.cos(a) * r * 0.045 * a, y - r * 0.5 + Math.sin(a) * r * 0.07 * a);
    c.stroke();
  }
}
