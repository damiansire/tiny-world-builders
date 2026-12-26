/* Windows, doors and the steps in front of them. */
import { mata } from './adornos';
import {
  CREMA,
  FLORES,
  MADERA,
  VIDRIO,
  bola,
  linea,
  luz,
  pintar,
  placa,
  recortar,
  sombra,
  trazo,
  type Lienzo,
} from './trazos';
import type { Lamina, Pared } from './volumen';

export interface OpcionesDeVentana {
  readonly w?: number;
  readonly h?: number;
  /** How round it is on top. */
  readonly arco?: number;
  readonly marco?: string;
  readonly postigos?: string | null;
  readonly cortina?: string | null;
  readonly jardinera?: boolean;
  readonly flores?: readonly string[];
  readonly semilla?: number;
}
/** A window with its depth, frame and sill and, if wanted, shutters and a box with flowers. */
export function ventana(
  c: Lienzo,
  f: Pared,
  u: number,
  z: number,
  o: OpcionesDeVentana = {},
): void {
  const { w = 19, h = 23, arco = 0, postigos, cortina, semilla = 1, flores = [FLORES[0]] } = o,
    marco = f.tono(o.marco ?? CREMA),
    techo = -z - h;
  /** Its hole, `m` wider on each side. */
  const forma = (m: number): void => {
    const a = w / 2 + m;
    c.beginPath();
    if (!arco) {
      c.roundRect(u - a, techo - m, a * 2, h + m * 2, 1.5);
      return;
    }
    c.moveTo(u - a, -z + m);
    c.lineTo(u - a, techo + arco);
    c.quadraticCurveTo(u - a, techo - m, u, techo - m);
    c.quadraticCurveTo(u + a, techo - m, u + a, techo + arco);
    c.lineTo(u + a, -z + m);
    c.closePath();
  };
  const postigo = (x: number, color: string): void => {
    placa(c, [x, techo + 0.5, 8.8, h - 0.5], 1.2, f.tono(color), { tinta: 1.1 });
    for (let k = 1; k < 5; k++) {
      const y = techo + (k * h) / 5;
      linea(
        c,
        [
          [x + 1.6, y],
          [x + 7.2, y],
        ],
        1,
        sombra(f.tono(color), 0.32),
      );
    }
    linea(
      c,
      [
        [x + 1, techo + 1.6],
        [x + 1, -z - 1.6],
      ],
      1,
      luz(color, 0.5),
    );
  };
  const vidrio = (): void => {
    c.fillStyle = f.tono('#ffb95a', 0.1);
    c.fillRect(u - w / 2, -z - h * 0.42, w, h);
    c.fillStyle = 'rgba(120,58,70,.30)';
    c.fillRect(u - w / 2, techo - 2, w, 5);
    c.fillRect(u - w / 2, techo, 2.6, h);
    c.beginPath();
    c.moveTo(u - w * 0.1, techo);
    c.lineTo(u + w * 0.2, techo);
    c.lineTo(u - w * 0.26, -z);
    c.lineTo(u - w * 0.56, -z);
    pintar(c, 'rgba(255,255,255,.62)');
    if (!cortina) return;
    for (const l of [-1, 1]) {
      c.beginPath();
      c.moveTo(u + (l * w) / 2, techo);
      c.lineTo(u + l * w * 0.02, techo);
      c.quadraticCurveTo(u + l * w * 0.14, -z - h * 0.4, u + (l * w) / 2, -z - h * 0.26);
      pintar(c, f.tono(cortina, 0.14));
    }
  };
  f.en(c, () => {
    if (postigos) for (const l of [-1, 1]) postigo(u + l * (w / 2 + 6.2) - 4.4, postigos);
    forma(3);
    trazo(c, 3);
    pintar(c, marco);
    forma(0);
    trazo(c, 1.6, sombra(marco, 0.5));
    pintar(c, f.tono(VIDRIO, 0.1));
    recortar(c, () => forma(0), vidrio);
    c.beginPath();
    c.moveTo(u, -z);
    c.lineTo(u, techo);
    c.moveTo(u - w / 2, -z - h * 0.5);
    c.lineTo(u + w / 2, -z - h * 0.5);
    trazo(c, 2.4, marco);
  });
  f.caja(c, [u - w / 2 - 5, u + w / 2 + 5, z - 5, z - 1.6, 0, 4], '#e8d2ab', { tinta: 1.1 });
  if (!o.jardinera) return;
  f.caja(c, [u - w / 2 - 3, u + w / 2 + 3, z - 10, z - 3, 0, 7], MADERA, { tinta: 1.1 });
  const [x, y] = f.p(u, z - 3, 4.5);
  mata(c, [x, y + 2], {
    ancho: w + 7,
    alto: 9,
    semilla,
    flores,
    pendiente: f.lado === 'i' ? 0.5 : -0.5,
  });
}

/** A door of boards with its round top, standing on (u, 0). */
export function puerta(
  c: Lienzo,
  f: Lamina,
  u: number,
  color: string,
  o: { readonly w?: number; readonly h?: number; readonly marco?: string } = {},
): void {
  const { w = 21, h = 34 } = o,
    marco = f.tono(o.marco ?? '#e8d2ab'),
    hoja = f.tono(color),
    raya = (x0: number, x1: number, y0: number, y1: number, ancho: number, de: string): void =>
      linea(
        c,
        [
          [u + x0, y0],
          [u + x1, y1],
        ],
        ancho,
        de,
      );
  const forma = (m: number): void => {
    const r = w / 2 + m,
      hombro = -h + w * 0.42;
    c.beginPath();
    c.moveTo(u - r, 0);
    c.lineTo(u - r, hombro);
    c.bezierCurveTo(u - r, -h - m - 1.5, u + r, -h - m - 1.5, u + r, hombro);
    c.lineTo(u + r, 0);
    c.closePath();
  };
  f.en(c, () => {
    forma(4);
    trazo(c, 3.2);
    pintar(c, marco);
    for (const l of [-1, 1])
      for (const y of [-h * 0.18, -h * 0.46])
        raya((l * w) / 2, l * (w / 2 + 4), y, y, 1, sombra(marco, 0.4));
    forma(0);
    trazo(c, 1.8);
    pintar(c, hoja);
    recortar(
      c,
      () => forma(0),
      () => {
        for (let k = 1; k < 4; k++) {
          const x = -w / 2 + (k * w) / 4;
          raya(x, x, 0, -h, 1.1, sombra(hoja, 0.36));
        }
        c.fillStyle = luz(hoja, 0.35);
        c.fillRect(u - w / 2 + 1.2, -h, 2, h);
        c.fillStyle = 'rgba(70,30,80,.28)';
        c.fillRect(u - w / 2, -h - 3, w, 6.5);
      },
    );
    for (const y of [-h * 0.24, -h * 0.62]) raya(-w / 2 + 1, w * 0.1, y, y, 1.8, '#6b4a4a');
    bola(c, u, -h * 0.68, 4.2, VIDRIO, 1);
    bola(c, u - 1.2, -h * 0.72, 1.3, '#fffbe8');
    bola(c, u + w * 0.32, -h * 0.4, 1.7, '#ffcf5a', 0.8);
  });
}

/** Two steps of stone up to a floor at `z`, that begin `d` out of the wall. */
export function escalones(c: Lienzo, f: Pared, u: number, z: number, w = 15, d = 5): void {
  for (const k of [0, 1])
    f.caja(
      c,
      [u - w + k * 1.6, u + w - k * 1.6, 0, (z * (k + 1)) / 2.4, d, d + (2 - k) * 6],
      '#e4d5b4',
      { tinta: 1.3 },
    );
}
