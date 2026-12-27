/*
 * Pictures of what stands. It is seen from far away and without perspective: a picture that was taken some
 * degrees ago can be laid again with four numbers, and it still looks right. So while the planet turns only some
 * of them are taken again in each frame, the oldest first, and at rest nothing is drawn twice.
 */
import type { Lienzo } from '../../../drawings/pincel';
import type { Camara } from './camara';
import type { Cosa } from './cosas';
import { girado } from './vector';
import type { Volumen } from './volumen';

/**
 * How long it can take pictures in each frame: while it turns, when it has stopped and only they are left, and before
 * there is anything on the screen.
 */
const GIRANDO_MS = 3,
  QUIETA_MS = 7,
  ANTES_MS = 11;
/** While it turns, none has to be from longer ago than this, in radians: then its corners are out of place. */
const ATRASO = 0.26;
/** One bigger than this is not worth it: so near there are few things, and it is drawn as it is. */
const GRANDE_PX = 900_000;
/** After this many frames without being seen, a picture goes. */
const OLVIDO = 10;

interface Foto {
  readonly img: ImageBitmap;
  readonly firma: string;
  /** From where it was taken. */
  readonly m: Float64Array;
  readonly E: number;
  readonly vista: number;
  /** Its foot, inside the picture. */
  readonly px: number;
  readonly py: number;
  /** Where up was, and how much each pixel that way came towards who looks. */
  readonly sx: number;
  readonly sy: number;
  /** The last frame it was seen in. */
  usada: number;
}
/** The box of a thing around its foot, in pixels, from what it says that it takes. */
export function caja(
  { cam, ver }: Camara,
  { n, alto, bulto }: Cosa,
): readonly [x0: number, y0: number, w: number, h: number] {
  const [x, y] = ver(n),
    ux = x * alto * cam.E,
    uy = -y * alto * cam.E,
    m = bulto * cam.E + 4;
  return [Math.min(0, ux) - m, Math.min(0, uy) - m, Math.abs(ux) + 2 * m, Math.abs(uy) + 2 * m];
}
export type Fotos = ReturnType<typeof crearFotos>;

export function crearFotos(camara: Camara, volumen: Volumen) {
  const { cam, ver } = camara,
    { f } = volumen,
    fotos = new Map<string, Foto>(),
    // The same one for all: hundreds are taken in a second, and a canvas for each would fill the memory.
    papel = new OffscreenCanvas(1, 1),
    ctx = papel.getContext('2d') as unknown as Lienzo;
  let cuadro = 0,
    /** It changes each time that the planet turns or gets nearer. */
    vista = 0,
    q = cam.q,
    E = 0;

  function sacar(c: Cosa): void {
    const [x0, y0, w, h] = caja(camara, c),
      vieja = fotos.get(c.clave);
    vieja?.img.close();
    fotos.delete(c.clave);
    if (w * h > GRANDE_PX) return;
    volumen.pararse(ctx, c.n, c.f, c.h, c.escala, c.deDia);
    // On whole pixels, so that a picture and a drawing are the same.
    const X = Math.floor(f.ox + x0),
      Y = Math.floor(f.oy + y0),
      { ox, oy } = f,
      [ux, uy, uz] = ver(c.n);
    papel.width = Math.ceil(w) + 1;
    papel.height = Math.ceil(h) + 1;
    volumen.desde(X, Y, () => {
      volumen.pararse(ctx, c.n, c.f, c.h, c.escala, c.deDia);
      c.pintar(volumen, 0, Infinity);
    });
    const k = uz / Math.max(ux * ux + uy * uy, 0.2);
    fotos.set(c.clave, {
      img: papel.transferToImageBitmap(),
      firma: c.firma,
      m: cam.m.slice(),
      E: cam.E,
      vista,
      px: ox - X,
      py: oy - Y,
      sx: ux * k,
      sy: uy * k,
      usada: cuadro,
    });
  }

  return {
    /**
     * Before painting: takes the ones that are missing, and as many of the old ones as there is time for. True when
     * some are left for the next frame. The ones that are missing do not wait, unless nothing has been painted yet.
     */
    renovar(cosas: readonly Cosa[], primeras = false): boolean {
      cuadro++;
      const gira = q !== cam.q || E !== cam.E,
        cuanto = girado(q, cam.q) + Math.abs(Math.log(E / cam.E || 1)),
        // More than these would be work that nobody sees.
        bastan = gira && !primeras ? Math.ceil((cosas.length * cuanto) / ATRASO) : Infinity;
      if (gira) vista++;
      ({ q, E } = cam);
      const viejas: { readonly c: Cosa; readonly de: number }[] = [],
        vence = performance.now() + (primeras ? ANTES_MS : gira ? GIRANDO_MS : QUIETA_MS);
      for (const c of cosas) {
        const x = fotos.get(c.clave),
          sirve = x?.firma === c.firma;
        if (x) x.usada = cuadro;
        // Before the planet comes in, one of each is enough: a hand that turns it would make them all old again.
        if (!sirve || (!primeras && x.vista !== vista))
          viejas.push({ c, de: sirve ? x.vista : -1 });
      }
      viejas.sort((a, b) => a.de - b.de);
      // The ones without a picture go first, and the big ones never have one: they are not in the count.
      let hechas = 0;
      const alcanza = viejas.every(({ c, de }) => {
        if ((de >= 0 || primeras) && (hechas++ >= bastan || performance.now() > vence))
          return false;
        sacar(c);
        return true;
      });
      for (const [k, x] of fotos)
        if (cuadro - x.usada > OLVIDO) {
          x.img.close();
          fotos.delete(k);
        }
      return !alcanza;
    },
    /** Lays the picture where the thing is now. False when it has none. */
    poner(en: Lienzo, { clave, n, h }: Cosa, R: number): boolean {
      const x = fotos.get(clave);
      if (!x) return false;
      const { m, cx, cy } = cam,
        r = (R + h) * E,
        ox = cx + (m[0] * n[0] + m[1] * n[1] + m[2] * n[2]) * r,
        oy = cy - (m[3] * n[0] + m[4] * n[1] + m[5] * n[2]) * r;
      if (x.vista === vista) {
        en.setTransform(1, 0, 0, 1, 0, 0);
        en.drawImage(x.img, Math.round(ox - x.px), Math.round(oy - x.py));
        return true;
      }
      // What has turned since then. The picture is taken for a flat one that goes through the axis of the thing: its
      // foot and its top fall exactly where they have to.
      const giro = (i: number, j: number): number =>
          m[i * 3] * x.m[j * 3] + m[i * 3 + 1] * x.m[j * 3 + 1] + m[i * 3 + 2] * x.m[j * 3 + 2],
        k = E / x.E,
        fx = giro(0, 2),
        fy = giro(1, 2);
      en.setTransform(
        (giro(0, 0) + fx * x.sx) * k,
        -(giro(1, 0) + fy * x.sx) * k,
        -(giro(0, 1) + fx * x.sy) * k,
        (giro(1, 1) + fy * x.sy) * k,
        ox,
        oy,
      );
      en.drawImage(x.img, -x.px, -x.py);
      return true;
    },
    destruir(): void {
      for (const { img } of fotos.values()) img.close();
      fotos.clear();
      papel.width = papel.height = 0;
    },
  };
}
