/* The ship on the screen, and the wake that it leaves on the ball. */
import { TAU, escalon } from '../../../drawings/pincel';
import { CERCA, type Camara } from './camara';
import { MAR } from './colores';
import type { Dibujos } from './dibujos';
import type { Nave } from './en-pie';
import { R, aLaIzquierda, cruz, ir, lejos, llevar, punto, vueltaEnGrados, type V3 } from './esfera';
import type { Flotar } from './flotar';
import type { Hojas } from './hojas';
import type { Mirada } from './mirada';
import type { Motas } from './motas';
import type { Mundo } from './mundo';
import type { Barco } from './nave';
import type { Turno } from './orden';
import type { Tiempos } from './tiempos';
import type { Lienzo } from './tipos';

/** For how long the wake is seen. */
const DURA = 3.4;
/** At rest it shows us its side. In degrees. */
const DE_COSTADO = 62;
interface Huella {
  readonly p: V3;
  readonly l: V3;
  readonly t: number;
  /** How strong it is. */
  readonly f: number;
}
type Pixel = readonly [x: number, y: number];
/** What a hill may hide of it. */
const PORTE = { alto: 0, ancho: 50, sube: 80 };
export type Navio = ReturnType<typeof crearNavio>;

export function crearNavio(
  { cam, P, ver, parado, achate, asoma, deEsteLado }: Camara,
  barco: Barco,
  mirada: Mirada,
  mundo: Mundo,
  { reflejar, hundir }: Hojas,
  dibujos: Dibujos,
  flotar: Flotar,
  motas: Motas,
  tiempos: Tiempos,
  /** Others need to know where it is on the screen. */
  enPantalla: Nave,
) {
  const estela: Huella[] = [];
  let ola = 0;

  /** Where it faces on the screen: 0 is away from us and 90 is to the right. */
  function giro(): number {
    const f = llevar(mirada.f, mirada.foco, barco.p),
      rumbo = (-aLaIzquierda(barco.p, f, barco.d) * 180) / Math.PI,
      quieta = escalon(0.5, 2, barco.quieta);
    return rumbo + vueltaEnGrados(DE_COSTADO - rumbo) * quieta;
  }
  function pintar(c: Lienzo): void {
    const t = tiempos.t(),
      g = giro(),
      hoja = dibujos.capitan(g),
      ang = parado(barco.p, 0),
      a = achate(barco.p),
      { x, y } = P,
      e = P.k * 1.02,
      largo = 34 + 30 * Math.abs(Math.sin((g * Math.PI) / 180)),
      flota = Math.sin(t * 1.7) * 2.2 - Math.min(6, Math.abs(barco.v) * 0.02);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = 'rgba(20, 44, 84, 0.34)';
    c.beginPath();
    c.ellipse(x + 5 * e, y + 4 * e, largo * 1.12 * e, largo * a * 0.72 * e, 0, 0, TAU);
    c.fill();
    reflejar(c, hoja, { x, y: y + 12 * e, ang, ex: e, ey: e * 0.72 }, t, 0.4, 0.92);
    const mece = ang + barco.balanceo + Math.sin(t * 1.3) * 0.022;
    hundir(c, hoja, { x, y, ang: mece, ex: e, ey: e }, flota - 14, 14);
    flotar.faldon(c, [x, y + e], largo * 1.04 * e, a * 0.62, ang);
    if (barco.v > 60 && Math.random() < 0.5)
      motas.volar(ir(barco.p, barco.d, 46), 6, {
        x: (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 150,
        vy: 50 + Math.random() * 60,
        r: 2 + Math.random() * 2.4,
        color: MAR.espuma,
        dura: 0.5,
        cae: 300,
      });
  }
  return {
    avanzar(dt: number): void {
      const ahora = tiempos.ahora(),
        ultima = estela.at(-1);
      if (Math.abs(barco.v) > 24 && (!ultima || lejos(ultima.p, barco.p) > 13))
        estela.push({
          p: ir(barco.p, barco.d, -38),
          l: cruz(barco.p, barco.d),
          t: ahora,
          f: Math.min(1, Math.abs(barco.v) / 240),
        });
      while (estela.length && ahora - estela[0].t > DURA) estela.shift();
      ola -= dt;
      if (ola > 0 || barco.quieta <= 0.4) return;
      ola = 2.1;
      motas.anillo({ p: barco.p, r: 58, crece: 40, dura: 2.4 });
    },
    /** Its mast comes out over the horizon before it does. */
    turnos(): Turno[] {
      ver(barco.p, 0);
      const { c } = P,
        aca = deEsteLado();
      Object.assign(enPantalla, { x: P.x, y: P.y, e: P.k, k: aca ? c : 0 });
      if (!asoma()) return [];
      let clave = c;
      for (const { pasos } of mundo.puentes()) {
        // This near, it can be under its boards.
        if (!pasos.some((q) => lejos(q.p, barco.p) < 62)) continue;
        // Right before the bridge, that goes by the middle of its part on this side.
        const ks = pasos.map((q) => punto(q.p, cam.u)).filter((k) => k >= cam.hor === c >= cam.hor);
        if (ks.length) clave = Math.min(clave, ks[ks.length >> 1] - 1e-6);
      }
      return [{ clave, pie: { p: barco.p, ...PORTE }, pintar }];
    },
    /** Two lines that open, and foam between them that goes out. */
    pintarEstela(c: Lienzo): void {
      const capas: Pixel[][][] = [[], [], [], []],
        ahora = tiempos.ahora();
      /** The four corners of a piece, or nothing if one of them is behind the eye. */
      function pieza(capa: number, esquinas: readonly (readonly [o: Huella, a: number])[]): void {
        const q: Pixel[] = [];
        for (const [{ p, l }, a] of esquinas) {
          const k = a / R;
          ver([p[0] + l[0] * k, p[1] + l[1] * k, p[2] + l[2] * k], 0);
          if (P.z <= CERCA) return;
          q.push([P.x, P.y]);
        }
        capas[Math.min(3, capa)].push(q);
      }
      for (let i = 1; i < estela.length; i++) {
        const a = estela[i - 1],
          b = estela[i],
          ea = (ahora - a.t) / DURA,
          eb = (ahora - b.t) / DURA;
        if (lejos(a.p, b.p) > 60 || punto(a.p, cam.u) < cam.hor) continue;
        const adentro = (e: number, o: Huella) => 13 + e * 64 * o.f + Math.sin(o.t * 9) * 1.6,
          afuera = (e: number, o: Huella) => 13 + e * 64 * o.f + (8 - e * 6) * o.f;
        for (const s of [-1, 1])
          pieza(Math.floor(ea * 4), [
            [a, s * adentro(ea, a)],
            [a, s * afuera(ea, a)],
            [b, s * afuera(eb, b)],
            [b, s * adentro(eb, b)],
          ]);
        if (ea >= 0.62) continue;
        const w = 15 * (1 - ea) * b.f,
          tiembla = (o: Huella, r: number) => w * (0.6 + 0.4 * Math.sin(o.t * r));
        pieza(1 + Math.floor(ea * 4), [
          [a, -tiembla(a, 7)],
          [a, tiembla(a, 5)],
          [b, tiembla(b, 5)],
          [b, -tiembla(b, 7)],
        ]);
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = MAR.espuma;
      capas.forEach((q, k) => {
        c.beginPath();
        for (const [u, v, w, z] of q) {
          c.moveTo(...u);
          c.lineTo(...v);
          c.lineTo(...w);
          c.lineTo(...z);
          c.closePath();
        }
        c.globalAlpha = [0.92, 0.66, 0.4, 0.18][k];
        c.fill();
      });
      c.globalAlpha = 1;
    },
  };
}
