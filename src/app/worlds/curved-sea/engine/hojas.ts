/*
 * Everything that stands is drawn once, as a picture, and stamped as many times as it is there. Each picture
 * has a big copy and a small one: shrinking the big one on each frame costs more, and it sparkles.
 */
import { fotografiar } from '../../../drawings/foto';
import { cargarObra, type NombreDeObra, type Obra } from '../../../drawings/obras';
import type { Camara } from './camara';
import type { Lienzo } from './tipos';

/** From the place where it touches the ground: left, top, right and bottom. */
export type Caja = readonly [x0: number, y0: number, x1: number, y1: number];
export interface Hoja {
  readonly caja: Caja;
  /** How much finer than the others it is drawn. */
  readonly mas: number;
  readonly dibujar: (c: Lienzo) => void;
  grande: ImageBitmap | null;
  chica: ImageBitmap | null;
  /** Which parts of its box have something, row by row. */
  forma: Uint8ClampedArray | null;
  /** The last time that its big copy was used. */
  usada: number;
}
/** How much smaller the small copy is. */
const CHICA = 0.42,
  /** A big copy that nobody looked at for this long goes away, in seconds. */
  OLVIDA = 6,
  /** To know where something is painted, one place out of this many units is enough. */
  FORMA = 4;
/** Where a picture goes: a pixel, how much it leans, and pixels per unit to each side. */
export interface Sitio {
  readonly x: number;
  readonly y: number;
  readonly ang: number;
  readonly ex: number;
  readonly ey: number;
}
export type Hojas = ReturnType<typeof crearHojas>;

export function crearHojas({ cam }: Camara) {
  const hechas = new Map<string, Hoja>(),
    obras = new Map<NombreDeObra, Obra>();
  /** Pixels per unit of the big copies: what the nearest things need on this screen. */
  let fino = 2,
    ahora = 0;

  function hoja(id: string, caja: Caja, dibujar: (c: Lienzo) => void, mas = 1): Hoja {
    let h = hechas.get(id);
    if (!h) {
      h = { caja, mas, dibujar, grande: null, chica: null, forma: null, usada: 0 };
      hechas.set(id, h);
    }
    return h;
  }
  function hacer({ caja: [x0, y0, x1, y1], dibujar }: Hoja, e: number): ImageBitmap {
    return fotografiar((x1 - x0) * e, (y1 - y0) * e, (c) => {
      c.scale(e, e);
      c.translate(-x0, -y0);
      c.lineCap = 'round';
      dibujar(c);
    });
  }
  /** Whether there is something of a picture `x`, `y` units from where it touches the ground. */
  function hayAlgo(h: Hoja, x: number, y: number): boolean {
    const [x0, y0, x1, y1] = h.caja,
      w = Math.ceil((x1 - x0) / FORMA),
      alto = Math.ceil((y1 - y0) / FORMA),
      i = Math.floor((x - x0) / FORMA),
      j = Math.floor((y - y0) / FORMA);
    if (i < 0 || j < 0 || i >= w || j >= alto) return false;
    if (!h.forma) {
      const c = new OffscreenCanvas(w, alto).getContext('2d')!;
      c.scale(1 / FORMA, 1 / FORMA);
      c.translate(-x0, -y0);
      h.dibujar(c as unknown as Lienzo);
      h.forma = c.getImageData(0, 0, w, alto).data;
    }
    return h.forma[(j * w + i) * 4 + 3] > 127;
  }
  const chica = (h: Hoja) => (h.chica ??= hacer(h, fino * h.mas * CHICA));
  /** The copy that looks best at `e` pixels per unit. */
  function copia(h: Hoja, e: number): ImageBitmap {
    if (e < fino * h.mas * 0.5) return chica(h);
    h.usada = ahora;
    return (h.grande ??= hacer(h, fino * h.mas));
  }
  /** From here on, what is drawn is in the units of something that stands there. */
  function pararse(c: Lienzo, { x, y, ang, ex, ey }: Sitio): void {
    const s = Math.sin(ang),
      k = Math.cos(ang);
    c.setTransform(k * ex, s * ex, -s * ey, k * ey, x, y);
  }
  function vaciar(): void {
    for (const h of hechas.values()) {
      h.grande?.close();
      h.chica?.close();
      h.grande = h.chica = null;
    }
  }
  return {
    hoja,
    pararse,
    copia,
    hayAlgo,
    vaciar,
    /** `viento` pushes its top aside. */
    poner(c: Lienzo, h: Hoja, { x, y, ang, ex, ey }: Sitio, viento = 0): void {
      const s = Math.sin(ang),
        k = Math.cos(ang),
        [x0, y0, x1, y1] = h.caja;
      c.setTransform(k * ex, s * ex, -s * ey - viento * ex * k, k * ey - viento * ex * s, x, y);
      c.drawImage(copia(h, Math.max(Math.abs(ex), ey)), x0, y0, x1 - x0, y1 - y0);
    },
    /** Upside down in the water: strips that move, fainter the farther from the shore. `hasta` is how much. */
    reflejar(c: Lienzo, h: Hoja, s: Sitio, t: number, fuerza = 0.34, hasta = 1): void {
      const img = chica(h),
        [x0, y0, x1, y1] = h.caja,
        alto = -y0 * hasta,
        // When it is small, nobody counts its strips.
        tiras = alto * s.ey > 60 ? 13 : alto * s.ey > 26 ? 5 : 3,
        e = img.height / (y1 - y0);
      pararse(c, { ...s, ey: -s.ey });
      for (let i = 0; i < tiras; i++) {
        const q = i / tiras,
          d = (alto / tiras) * (0.94 - q * 0.39),
          corre = Math.sin(t * 2.1 + q * 22 + s.x * 0.01) * (1 + q * 5.5),
          arriba = -q * alto - d;
        c.globalAlpha = fuerza * (1 - q * 0.72);
        c.drawImage(img, 0, (arriba - y0) * e, img.width, d * e, x0 + corre, arriba, x1 - x0, d);
      }
      c.globalAlpha = 1;
    },
    /** Something that floats: it goes `baja` units down, and what is under `linea` is not seen. */
    hundir(c: Lienzo, h: Hoja, s: Sitio, baja: number, linea = 0): void {
      const img = copia(h, Math.abs(s.ex)),
        [x0, y0, x1, y1] = h.caja,
        e = img.height / (y1 - y0),
        alto = Math.min(y1 - y0, linea - baja - y0);
      if (alto <= 0) return;
      pararse(c, s);
      c.drawImage(img, 0, 0, img.width, alto * e, x0, y0 + baja, x1 - x0, alto);
    },
    /** One of the buildings of the adventure. Null until its picture has loaded. */
    obra(id: NombreDeObra): Hoja | null {
      let o = obras.get(id);
      if (!o) obras.set(id, (o = cargarObra(id)));
      if (!o.lista()) return null;
      const { w, h, px, py, dibujar } = o;
      return hoja('obra' + id, [-px, -py, w - px, h - py], dibujar);
    },
    /** Another screen may need other pictures. */
    afinar(): void {
      const f = Math.max(1.2, Math.min(2.5, cam.foco * 0.0014));
      if (Math.abs(f - fino) <= 0.15) return;
      fino = f;
      vaciar();
    },
    /** Lets go of the big copies that nobody looks at. */
    ordenar(hora: number): void {
      ahora = hora;
      for (const h of hechas.values())
        if (h.grande && ahora - h.usada > OLVIDA) {
          h.grande.close();
          h.grande = null;
        }
    },
  };
}
