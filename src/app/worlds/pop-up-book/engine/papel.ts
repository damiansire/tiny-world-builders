/*
 * Paper: a drawing becomes a cut-out, with its pale edge, its thickness, its fold, its white back and its
 * shadow. Each one is made once for each size, and stamped many times.
 */
import { azar } from '../../../drawings/azar';
import { TAU, TINTA } from '../../../drawings/pincel';
import type { Lienzo, Rect } from './tipos';

export const CREMA = '#fff6e4',
  CANTO = '#c9b497',
  SOMBRA = '#22153f';

export interface Cartulina {
  /** How much pale card is left around the ink. */
  readonly borde?: number;
  readonly grosor?: number;
  /** How dark the side that is folded away from the light is. */
  readonly pliegue?: number;
  /** For what is made of thick card: how deep it is. */
  readonly cuerpo?: number;
  readonly grano?: boolean;
}
export interface Recorte {
  readonly caja: Rect;
  /** The scale it is painted at. 0 when it is not painted. */
  e: number;
  /** The last frame that stamped it. */
  uso: number;
  frente: HTMLCanvasElement;
  sombra: HTMLCanvasElement;
  /** Only what falls shows it. */
  dorso: HTMLCanvasElement | null;
}
interface Pedido extends Recorte {
  readonly dibujar: (ctx: Lienzo) => void;
  readonly op: Cartulina;
}
/** In frames. */
const SIN_USAR = 240;
export type TallerDePapel = ReturnType<typeof crearTallerDePapel>;

export function lienzo(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
/** A phone keeps the memory of a canvas for a while after nobody uses it. */
export function soltar(...lienzos: readonly HTMLCanvasElement[]): void {
  for (const c of lienzos) c.width = c.height = 0;
}

export function crearTallerDePapel() {
  const recortes = new Map<string, Pedido>(),
    grano = fibras(),
    vacio = lienzo(1, 1);
  let escala = 1,
    cuadro = 0,
    /** How many can still be painted again in this frame. */
    cupo = 0,
    atrasados = false;

  /** The fibres of the card, over what is already painted. */
  function conGrano(ctx: Lienzo): void {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = ctx.createPattern(grano, 'repeat')!;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }
  function recorte(
    clave: string,
    [x, y, w, h]: Rect,
    dibujar: (ctx: Lienzo) => void,
    op: Cartulina = {},
  ): Recorte {
    let r = recortes.get(clave);
    if (!r) {
      const caja: Rect = [x - 8, y - 8, w + 16, h + 16];
      r = { caja, dibujar, op, e: 0, uso: 0, frente: vacio, sombra: vacio, dorso: null };
      recortes.set(clave, r);
    }
    return r;
  }
  /**
   * Painted at the size of now, or at the one of before when this frame has already painted enough. With `ya`
   * it does not wait: it is for a picture that is made only once.
   */
  function listo(r: Recorte, ya = false): Recorte {
    r.uso = cuadro;
    if (r.e === escala || (!hayCupo() && r.e && !ya)) return r;
    pintar(r as Pedido, escala);
    return r;
  }
  /** Asks for the turn to paint one more. Without it, what is stamped is at an old size. */
  function hayCupo(): boolean {
    if (cupo-- > 0) return true;
    atrasados = true;
    return false;
  }
  function pintar(r: Pedido, e: number): void {
    const [x, y, w, h] = r.caja,
      { borde = 3, grosor = 2.6, pliegue = 0, cuerpo = 0, grano: conFibras = true } = r.op,
      base = lienzo(w * e, h * e),
      g = base.getContext('2d')!,
      enSuLugar = (): void => g.setTransform(e, 0, 0, e, -x * e, -y * e);
    enSuLugar();
    r.dibujar(g);
    enSuLugar();
    if (pliegue) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = `rgba(52, 26, 92, ${pliegue})`;
      g.fillRect(0, y, w, h);
      g.fillStyle = 'rgba(255, 250, 230, .35)';
      g.fillRect(-0.9, y, 1.2, h);
      g.globalCompositeOperation = 'source-over';
    }
    if (conFibras) conGrano(g);

    const claro = engordar(base, CREMA, borde * e),
      canto = tenido(claro, CANTO),
      frente = lienzo(base.width, base.height),
      f = frente.getContext('2d')!;
    if (cuerpo) {
      // Its side is pale, with the ink of its back edge.
      const lado = tenido(claro, '#b79a86'),
        fin = engordar(claro, TINTA, 1.2 * e);
      f.drawImage(fin, (cuerpo + 0.8) * 0.92 * e, -cuerpo * 0.5 * e);
      for (let q = cuerpo; q > 0; q -= 0.8) f.drawImage(lado, q * 0.92 * e, -q * 0.5 * e);
      soltar(lado, fin);
    }
    for (let q = grosor; q > 0; q -= 0.7) f.drawImage(canto, q * e, q * 0.45 * e);
    f.drawImage(claro, 0, 0);
    f.drawImage(base, 0, 0);

    const sombra = lienzo(base.width / 2, base.height / 2),
      oscuro = tenido(claro, SOMBRA);
    sombra.getContext('2d')!.drawImage(oscuro, 0, 0, sombra.width, sombra.height);
    soltar(base, claro, canto, oscuro);
    olvidar(r);
    Object.assign(r, { e, frente, sombra });
  }
  /** The white back, from the same shape as the shadow. */
  function dorsoDe(r: Recorte): HTMLCanvasElement {
    if (r.dorso) return r.dorso;
    // It is seen for a moment, and the shape it comes from has half of the size too.
    const { width, height } = r.sombra,
      e = r.e / 2,
      dorso = lienzo(width, height),
      d = dorso.getContext('2d')!,
      { grosor = 2.6 } = (r as Pedido).op,
      canto = tenido(r.sombra, CANTO),
      cara = tenido(r.sombra, '#f7ecd8');
    for (let q = grosor; q > 0; q -= 0.7) d.drawImage(canto, q * e, -q * 0.45 * e);
    d.drawImage(cara, 0, 0);
    conGrano(d);
    soltar(canto, cara);
    r.dorso = dorso;
    return dorso;
  }
  function olvidar(r: Recorte): void {
    for (const c of [r.frente, r.sombra, r.dorso]) if (c && c !== vacio) soltar(c);
    Object.assign(r, { e: 0, frente: vacio, sombra: vacio, dorso: null });
  }
  return {
    recorte,
    listo,
    hayCupo,
    dorsoDe,
    conGrano,
    escala: () => escala,
    /**
     * From now on they are painted at another size. The old ones serve until their turn comes, and the ones
     * that nobody has used for a while are let go.
     */
    aEscala(e: number): void {
      escala = e;
      for (const r of recortes.values()) if (r.e && cuadro - r.uso > SIN_USAR) olvidar(r);
    },
    /** Another frame. True when the last one stamped something at an old size. */
    otroCuadro(cuantos: number): boolean {
      const habia = atrasados;
      cupo = cuantos;
      atrasados = false;
      cuadro++;
      return habia;
    },
    destruir(): void {
      for (const r of recortes.values()) olvidar(r);
      recortes.clear();
      soltar(grano, vacio);
    },
  };
}

/** The same shape in one color. */
function tenido(c: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const r = lienzo(c.width, c.height),
    g = r.getContext('2d')!;
  g.drawImage(c, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, r.width, r.height);
  return r;
}
/** The same shape in one color, some pixels wider to every side. */
function engordar(c: HTMLCanvasElement, color: string, m: number): HTMLCanvasElement {
  const t = tenido(c, color),
    r = lienzo(c.width, c.height),
    g = r.getContext('2d')!;
  for (let q = 0; q < 12; q++)
    g.drawImage(t, Math.cos((q / 12) * TAU) * m, Math.sin((q / 12) * TAU) * m);
  g.drawImage(t, 0, 0);
  soltar(t);
  return r;
}
/** A tile of paper: specks and some fibres. */
function fibras(): HTMLCanvasElement {
  const LADO = 192,
    c = lienzo(LADO, LADO),
    g = c.getContext('2d')!,
    d = g.createImageData(LADO, LADO);
  for (let k = 0; k < LADO * LADO; k++) {
    const a = azar(k * 0.731);
    d.data.set(a > 0.5 ? [255, 250, 235, (a - 0.5) * 34] : [50, 30, 70, (0.5 - a) * 26], k * 4);
  }
  g.putImageData(d, 0, 0);
  g.lineCap = 'round';
  g.lineWidth = 0.8;
  for (let k = 0; k < 40; k++) {
    const x = azar(k) * LADO,
      y = azar(k + 50) * LADO,
      a = azar(k + 90) * TAU;
    g.strokeStyle = k % 2 ? 'rgba(255, 250, 235, .12)' : 'rgba(60, 40, 80, .07)';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
    g.stroke();
  }
  return c;
}
