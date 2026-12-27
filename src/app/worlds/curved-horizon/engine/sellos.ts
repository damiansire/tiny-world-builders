/* Pictures of what stands: each thing is drawn once and stamped many times, with a shadow of the same shape. */
import { azar } from '../../../drawings/azar';
import { ALTO_DE_PISO, dibujarCasa, loQueOcupa, type Porte } from '../../../drawings/casas';
import { cargarObra, type NombreDeObra, type Obra } from '../../../drawings/obras';
import { fotografiar, tenir } from '../../../drawings/foto';
import { TAU, bola, figura, poligono } from '../../../drawings/pincel';
import { PLANTAS } from './dibujo-plantas';
import type { Lienzo, NombreDePlanta } from './tipos';

export const COLOR_SOMBRA = '#2a2a66';
export interface Estampa {
  readonly img: ImageBitmap;
  readonly w: number;
  readonly h: number;
  /** Where its foot is, inside the picture. */
  readonly px: number;
  readonly py: number;
}
export interface Sello extends Estampa {
  readonly sombra: ImageBitmap;
}
type Medidas = readonly [w: number, h: number, px: number, py: number];
export type Sellos = ReturnType<typeof crearSellos>;

export function crearSellos() {
  const estampas = new Map<string, Estampa>(),
    hechos = new Map<string, Sello>(),
    rojos = new Map<Sello, Estampa>(),
    obras = new Map<NombreDeObra, Obra>();
  /** A drawing of w x h with its foot at (px, py), and `e` pixels for each unit. */
  function estampa(
    clave: string,
    [w, h, px, py]: Medidas,
    dibujar: (ctx: Lienzo) => void,
    e = 2.2,
  ): Estampa {
    let s = estampas.get(clave);
    if (!s) {
      const img = fotografiar(w * e, h * e, (c) => {
        c.scale(e, e);
        c.translate(px, py);
        dibujar(c);
      });
      estampas.set(clave, (s = { img, w, h, px, py }));
    }
    return s;
  }
  function sello(clave: string, m: Medidas, dibujar: (ctx: Lienzo) => void, e?: number): Sello {
    let s = hechos.get(clave);
    if (!s) {
      const sin = estampa(clave, m, dibujar, e);
      hechos.set(clave, (s = { ...sin, sombra: tenir(sin.img, 3, COLOR_SOMBRA) }));
    }
    return s;
  }
  return {
    /** Without a shadow, for what is small and in the air. */
    estampa,
    planta(tipo: NombreDePlanta, id: number): Sello {
      const { w, h, px, py, pinta } = PLANTAS[tipo],
        v = Math.floor(azar(id * 2.3 + 1) * 3);
      return sello(tipo + v, [w, h, px, py], (c) => pinta(c, v), 2);
    },
    casa(h: Porte): Sello {
      const { alto, media } = loQueOcupa(h),
        w = 2 * media + 20,
        clave = `casa${h.ancho},${h.pisos},${h.estilo}`;
      return sello(clave, [w, alto + 46, w / 2, alto + 28], (c) => {
        fondoDeCasa(c, h);
        dibujarCasa(c, h);
      });
    },
    farol: (): Sello => sello('farol', [40, 96, 20, 90], farol),
    fuente: (): Sello => sello('fuente', [150, 130, 75, 104], fuente),
    /** Null until its picture has loaded. */
    obra(id: NombreDeObra): Sello | null {
      let o = obras.get(id);
      if (!o) obras.set(id, (o = cargarObra(id)));
      return o.lista() ? sello('obra' + id, [o.w, o.h, o.px, o.py], o.dibujar) : null;
    },
    /** How many buildings have loaded. */
    listas: () => [...obras.values()].filter((o) => o.lista()).length,
    /** The same drawing in red: what is about to go, or does not fit. */
    enRojo(s: Sello): Estampa {
      let r = rojos.get(s);
      if (!r) rojos.set(s, (r = { ...s, img: tenir(s.img, 1, 'rgba(214, 40, 70, 0.62)', true) }));
      return r;
    },
    vaciar(): void {
      for (const s of [...rojos.values(), ...estampas.values()]) s.img.close();
      for (const s of hechos.values()) s.sombra.close();
      rojos.clear();
      estampas.clear();
      hechos.clear();
      obras.clear();
    },
  };
}

/** From above, a flat roof has a back that the front of the drawing does not show: a little garden. */
export function fondoDeCasa(ctx: Lienzo, { ancho, pisos, estilo }: Porte): void {
  if (estilo !== 'taller') return;
  const y = -2 - pisos * ALTO_DE_PISO,
    a = (ancho + 30) * 0.4;
  poligono(ctx, [
    [-a, y - 30],
    [-a * 0.93, y - 66],
    [a * 0.93, y - 66],
    [a, y - 30],
  ]);
  figura(ctx, '#3f9c88', 3);
  poligono(ctx, [
    [-a * 0.9, y - 34],
    [-a * 0.85, y - 60],
    [a * 0.85, y - 60],
    [a * 0.9, y - 34],
  ]);
  ctx.fillStyle = '#e8dcc6';
  ctx.fill();
  ctx.fillStyle = '#d3c2a8';
  ctx.fillRect(-a * 0.86, y - 60, a * 1.72, 7);
  for (const [x, color] of [
    [-0.62, '#ff9fcf'],
    [-0.42, '#ffd46a'],
    [-0.2, '#ff9fcf'],
  ] as const) {
    ctx.beginPath();
    ctx.rect(x * a - 8, y - 50, 16, 9);
    figura(ctx, '#b97c4c', 2);
    bola(ctx, x * a - 3, y - 53, 5, '#4a9a72');
    bola(ctx, x * a + 4, y - 53, 5, '#74bd8c');
    bola(ctx, x * a, y - 57, 3, color);
  }
}
function farol(c: Lienzo): void {
  c.beginPath();
  c.roundRect(-8, -6, 16, 8, 3);
  figura(c, '#6b5a78');
  c.beginPath();
  c.rect(-2.6, -62, 5.2, 57);
  figura(c, '#7f6aa8');
  poligono(c, [
    [-9, -62],
    [-12, -80],
    [12, -80],
    [9, -62],
  ]);
  figura(c, '#ffe08a');
  c.fillStyle = '#fff6d8';
  poligono(c, [
    [-6, -64],
    [-8, -78],
    [-1, -78],
    [-1, -64],
  ]);
  c.fill();
  c.beginPath();
  c.moveTo(-15, -79);
  c.quadraticCurveTo(0, -92, 15, -79);
  c.closePath();
  figura(c, '#7f6aa8');
}
/** Without its drops, that are drawn live. */
function fuente(c: Lienzo): void {
  const elipse = (y: number, rx: number, ry: number, color: string, linea: number): void => {
    c.beginPath();
    c.ellipse(0, y, rx, ry, 0, 0, TAU);
    c.fillStyle = color;
    if (linea) figura(c, color, linea);
    else c.fill();
  };
  const vaso = (
    y: number,
    rx: number,
    ry: number,
    alto: number,
    color: string,
    claro: string,
  ): void => {
    c.beginPath();
    c.moveTo(-rx, y);
    c.lineTo(-rx * 0.94, y + alto);
    c.ellipse(0, y + alto, rx * 0.94, ry * 0.94, 0, Math.PI, 0, true);
    c.lineTo(rx, y);
    c.ellipse(0, y, rx, ry, 0, 0, Math.PI, false);
    figura(c, color, 3);
    c.fillStyle = claro;
    c.beginPath();
    c.moveTo(-rx + 3, y + 4);
    c.lineTo(-rx * 0.94 + 2, y + alto - 3);
    c.quadraticCurveTo(-rx * 0.8, y + alto + ry * 0.45, -rx * 0.5, y + alto + ry * 0.7);
    c.lineTo(-rx * 0.52, y + ry * 0.86);
    c.quadraticCurveTo(-rx * 0.84, y + ry * 0.55, -rx + 3, y + 4);
    c.fill();
  };
  vaso(-18, 66, 24, 16, '#c9b8d0', '#e9dcea');
  elipse(-18, 66, 24, '#efe4ee', 3);
  elipse(-17, 55, 18, '#4fb0c0', 2.6);
  elipse(-13, 47, 12, '#8fdde0', 0);
  c.beginPath();
  c.moveTo(-9, -14);
  c.quadraticCurveTo(-4, -34, -7, -50);
  c.lineTo(7, -50);
  c.quadraticCurveTo(4, -34, 9, -14);
  c.closePath();
  figura(c, '#d9c9de', 2.8);
  vaso(-52, 27, 9, 6, '#c9b8d0', '#efe4ee');
  elipse(-52, 27, 9, '#8fdde0', 2.8);
  poligono(c, [
    [0, -88],
    [12, -74],
    [0, -56],
    [-12, -74],
  ]);
  figura(c, '#f0167f', 2.8);
  c.fillStyle = '#ff8cc4';
  poligono(c, [
    [0, -86],
    [-11, -74],
    [-3, -72],
  ]);
  c.fill();
  c.fillStyle = '#b8015f';
  poligono(c, [
    [0, -58],
    [11, -74],
    [2, -71],
  ]);
  c.fill();
}
