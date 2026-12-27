/* How a piece is seen: standing, on its way, or as a shadow. */
import { limitar } from '../../../drawings/azar';
import { escalon } from '../../../drawings/pincel';
import { OJO, P0, tam, tumba, type Camara, type Proyeccion } from './camara';
import { dibujarCasa } from './dibujo-casa';
import { halo } from './dibujo-cosas';
import type { Giro } from './giro';
import { capa, trazar } from './hoja';
import type { Horno } from './horno';
import { CANTO, lienzo, soltar, type TallerDePapel } from './papel';
import type { DePie, Horneado } from './piezas';
import type { Pliegue } from './pliegues';
import { hayCarton } from './silueta';
import { alturaDe } from './suelo';
import type { Lienzo, Rect } from './tipos';

/** How dark a shadow is. */
export const ALFA = 0.32;
/**
 * A piece turns on its fold. `o` = 1 stands. On its way down it passes by its edge, shows its white back, and
 * slips into the page: `alto` is how tall it is seen, and less than 0 is its back. `sx` and `sy` lay its
 * shadow on the ground.
 */
export function girar(o: number, z: number): { alto: number; sx: number; sy: number } {
  const a = (o * Math.PI) / 2,
    k = tumba(z),
    s = Math.sin(a),
    cae = k * Math.cos(a) * escalon(0, 0.34, o);
  return { alto: s - cae, sx: -0.6 * s, sy: k * 0.5 * s - cae };
}

/** The light of a lamp, from its foot. */
const LUZ: Rect = [-46, -111, 92, 92];
/** How many pixels what is folded can be out of its place before it is painted for the new view. */
const CORRIDO = 1;

export type Pintor = ReturnType<typeof crearPintor>;

export function crearPintor(camara: Camara, papel: TallerDePapel, giro: Giro, horno: Horno) {
  const { cam, pr } = camara,
    luz = lienzo(128, 128),
    ensayo = lienzo(1, 1);
  halo(luz.getContext('2d')!);

  /** Its foot, where it is now. */
  function pie({ p, h }: DePie): readonly [X: number, Y: number] {
    if (!giro.corre()) return pr(p.x, p.z, h);
    const borde = horno.bordeDe(Math.max(0, p.nivel)) + 60;
    return pr(p.x, p.z, giro.alto(h, Math.max(60, Math.min(p.z - 40, borde))));
  }
  const escala = (d: DePie): number => tam(d.p.z) * cam.Z * d.talla;
  /**
   * What is folded in the space of the page, painted once for this view. Each of its points has its own height, so
   * to lean it as if it had only one is good just while the view moves.
   */
  function hornear(pliegue: Pliegue): Horneado {
    let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9],
      [bajo, alto] = [1e9, -1e9];
    const { x: vista } = cam,
      P: Proyeccion = (x, z, h) => P0(x - vista, z, h);
    const mide: Proyeccion = (x, z, h = 0) => {
      const q = P(x, z, h);
      bajo = Math.min(bajo, h);
      alto = Math.max(alto, h);
      x0 = Math.min(x0, q[0]);
      y0 = Math.min(y0, q[1]);
      x1 = Math.max(x1, q[0]);
      y1 = Math.max(y1, q[1]);
      return q;
    };
    pliegue(ensayo.getContext('2d')!, mide, 0, 1);
    const e = papel.escala(),
      caja: Rect = [x0 - 26, y0 - 26, x1 - x0 + 52, y1 - y0 + 52];
    const c = capa(caja, e, (g) => {
      pliegue(g, P, 0.9, 1);
      papel.conGrano(g);
    });
    return { ...c, e, x: vista, bajo, alto };
  }
  /** While the view moves the old one serves, a bit out of its place. */
  function corrido({ x, bajo, alto }: Horneado): boolean {
    const error = (((alto - bajo) / 2) * Math.abs(cam.x - x) * cam.Z) / OJO;
    return error > CORRIDO && !camara.va();
  }
  function horneado(d: DePie, pliegue: Pliegue): Horneado {
    const antes = d.horneado;
    if (antes && ((antes.e === papel.escala() && !corrido(antes)) || !papel.hayCupo()))
      return antes;
    if (antes) soltar(antes.img);
    return (d.horneado = hornear(pliegue));
  }

  /**
   * What is still and out of the screen is not painted, and does not take memory at the size of now. It may go
   * out of its box by `izq` and `der`, in parts of its height.
   */
  function fuera(d: DePie, [x, y, w, h]: Rect, izq: number, der: number): boolean {
    if (d.anim || giro.corre()) return false;
    const m = h * izq;
    return x - m > camara.ancho() || x + w + h * der < 0 || y - m > camara.alto() || y + h + m < 0;
  }
  function pintarPliegue(c: Lienzo, d: DePie, pliegue: Pliegue, o: number): void {
    const dpr = camara.dpr();
    if (o === 1 && !d.anim) {
      const { img, caja, x, bajo, alto } = horneado(d, pliegue),
        h = (bajo + alto) / 2;
      camara.enPlano(c, h, h, x);
      c.drawImage(img, ...caja);
      return;
    }
    const alza = giro.alto(0, Math.max(60, d.p.z - 80));
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    pliegue(c, (x, z, h = 0) => pr(x, z, h + alza), cam.Z * 0.88, o);
  }

  /** From here on nothing is painted over the sheets that are nearer than its feet. */
  function sinLasLomas(c: Lienzo, d: DePie, ox: number, oy: number): void {
    const dpr = camara.dpr();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const { nivel, lineas } of d.delante) {
      const h = giro.alto(alturaDe(nivel), horno.bordeDe(nivel));
      trazar(c, pr, lineas, h, -ox, -oy);
      c.rect(0, 0, c.canvas.width / dpr, c.canvas.height / dpr);
      c.clip('evenodd');
    }
  }
  /** `ox` and `oy` say where on the screen the corner of `c` is. */
  function pintarAsomada(c: Lienzo, d: DePie, ox = 0, oy = 0): void {
    c.save();
    sinLasLomas(c, d, ox, oy);
    pintarPieza(c, d, ox, oy);
    c.restore();
  }
  function pintarPieza(c: Lienzo, d: DePie, ox = 0, oy = 0): void {
    const { p } = d,
      o = d.o * giro.ola(p.z);
    if (o <= 0.01) return;
    if (d.pliegue) return pintarPliegue(c, d, d.pliegue, o);
    const [x0, y0] = pie(d),
      [X, Y] = [x0 - ox, y0 - oy],
      dpr = camara.dpr(),
      s = escala(d),
      k = s * dpr;
    if (d.armando && p.tipo === 'casa') {
      c.setTransform(k, 0, 0, k, X * dpr, Y * dpr);
      dibujarCasa(c, p.casa, d.armando);
      return;
    }
    if (!d.recorte) return;
    const r = papel.listo(d.recorte),
      [x, , w] = r.caja,
      { alto } = girar(o, p.z);
    if (Math.abs(alto) < 0.012) {
      // Right by its edge, all there is to see is the thickness of the card.
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = CANTO;
      c.fillRect(X + (x + 10) * s, Y - 1.2, (w - 20) * s, 2.4);
      return;
    }
    c.setTransform(k, 0, (d.mece?.a ?? 0) * k, alto * k, X * dpr, Y * dpr);
    if (alto < 0) {
      c.drawImage(papel.dorsoDe(r), ...r.caja);
      return;
    }
    c.drawImage(r.frente, ...r.caja);
    if (o < 0.9) {
      c.globalAlpha = (0.9 - o) * 0.5;
      c.drawImage(r.sombra, ...r.caja);
      c.globalAlpha = 1;
    }
    if (p.tipo === 'farol' && o > 0.8) {
      c.setTransform(k, 0, 0, k, X * dpr, Y * dpr);
      c.drawImage(luz, ...LUZ);
    }
  }

  /** How far to the left the camera has moved that row of what is folded, since it was painted. */
  function corrimiento({ x, bajo, alto }: Horneado, v: number): number {
    return ((cam.x - x) * (v + OJO)) / (OJO - (bajo + alto) / 2);
  }
  /** Where it is on the screen when it does not move. */
  function caja(d: DePie): Rect {
    if (d.pliegue) {
      const suyo = d.horneado ?? horneado(d, d.pliegue),
        [x, y, w, h] = suyo.caja,
        // Moving sideways leans it: its near end goes farther than its far end, and a long bridge has both.
        corre = [y, y + h].map((v) => corrimiento(suyo, v)),
        X = camara.ancho() / 2 + cam.Z * (x - Math.max(...corre)),
        inclina = Math.abs(corre[0] - corre[1]);
      return [X - 4, cam.base + cam.Z * y - 4, (w + inclina) * cam.Z + 8, h * cam.Z + 8];
    }
    const [X, Y] = pr(d.p.x, d.p.z, d.h),
      s = escala(d),
      [x, y, w, h] = d.recorte?.caja ?? [0, 0, 0, 0];
    if (d.p.tipo !== 'farol') return [X + x * s - 4, Y + y * s - 6, w * s + 8, h * s + 10];
    // Its light is wider than its post.
    const [u, v, ancho] = LUZ;
    return [X + u * s - 4, Y + v * s - 6, ancho * s + 8, (y + h - v) * s + 10];
  }

  return {
    caja,
    /** Its card is at that pixel. Something else may be in front. */
    cubre(d: DePie, X: number, Y: number): boolean {
      if (d.pliegue) {
        const suyo = d.horneado ?? horneado(d, d.pliegue),
          v = (Y - cam.base) / cam.Z,
          u = (X - camara.ancho() / 2) / cam.Z + corrimiento(suyo, v);
        return hayCarton(suyo.img, () => suyo.img, suyo.caja, u, v);
      }
      const { recorte } = d;
      if (!recorte) return false;
      const [x, y] = pie(d),
        s = escala(d);
      return hayCarton(
        recorte,
        () => papel.listo(recorte).frente,
        recorte.caja,
        (X - x) / s,
        (Y - y) / s,
      );
    },
    sombra(c: Lienzo, d: DePie): void {
      const { p } = d,
        o = d.o * giro.ola(p.z);
      // A water lily lies on the water, and a house that begins to unfold has no body yet.
      if (o <= 0.01 || !d.recorte || (d.armando && d.armando.fondo < 0.5)) return;
      if ((p.tipo === 'planta' && p.planta === 'nenufar') || fuera(d, caja(d), 0, 0.65)) return;
      const r = papel.listo(d.recorte),
        [X, Y] = pie(d),
        dpr = camara.dpr(),
        k = escala(d) * dpr,
        { sx, sy } = girar(o, p.z);
      c.globalAlpha = ALFA * limitar(o * 2.2, 0, 1);
      c.setTransform(k, 0, sx * k, sy * k, X * dpr, Y * dpr);
      c.drawImage(r.sombra, ...r.caja);
      c.globalAlpha = 1;
    },
    /**
     * In its place among the others: only a hill in front of it can hide a part. To cut it is dear, so the
     * second time that it is seen from the same place it is kept as a picture.
     */
    pieza(c: Lienzo, d: DePie): void {
      const suya = caja(d);
      // A plant leans when it shakes.
      if (fuera(d, suya, 0.1, 0.1)) return;
      if (!d.delante.length) return pintarPieza(c, d);
      if (!d.recorte || d.anim || d.armando || d.mece || giro.corre()) return pintarAsomada(c, d);
      const dpr = camara.dpr(),
        desde = [...pie(d), escala(d), dpr, d.delante, papel.listo(d.recorte).frente],
        antes = d.asoma;
      if (!antes || desde.some((v, k) => v !== antes.desde[k])) {
        if (antes?.img) soltar(antes.img);
        d.asoma = { desde, img: null };
        return pintarAsomada(c, d);
      }
      // On whole pixels.
      const [x, y, w, h] = suya,
        X = Math.floor(x * dpr),
        Y = Math.floor(y * dpr);
      if (!antes.img) {
        antes.img = lienzo(w * dpr + 1, h * dpr + 1);
        pintarAsomada(antes.img.getContext('2d')!, d, X / dpr, Y / dpr);
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(antes.img, X, Y);
    },
    /** The same with room for how it moves now. */
    cajaViva(d: DePie): Rect {
      if (!d.anim) {
        const [x, y, w, h] = d.pantalla;
        return [x - h * 0.09, y, w + h * 0.18, h];
      }
      const [x, y, w, h] = caja(d);
      if (d.pliegue) return [x - 20, y - 60, w + 40, h + 90];
      return [x - h * 0.2, y - h * 0.25, w + h * 1.1, h * 1.9];
    },
    destruir(): void {
      soltar(luz, ensayo);
    },
  };
}
