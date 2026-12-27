/*
 * How the planet turns. The ground goes with the hand, it keeps the push that it had when the hand let go, and
 * nothing ever jumps: each way of moving starts from where the planet is.
 */
import { limitar } from '../../../drawings/azar';
import { escalon } from '../../../drawings/pincel';
import { ancha, type Camara } from './camara';
import {
  angulo,
  cruz,
  deVector,
  ejeAngulo,
  girado,
  girarQ,
  largo,
  mezclarQ,
  norma,
  por,
  suma,
  type Giro as Q,
  type V3,
} from './vector';

/** The village in the middle: a screen that stands up looks at it from higher. */
const TUMBADA = girarQ(ejeAngulo([0, 1, 0], -0.02), ejeAngulo([1, 0, 0], -0.92)),
  DE_PIE = ejeAngulo([1, 0, 0], -0.7);
/** The entrance: how long it takes, and how much of a turn it is. */
const ENTRA_S = 1.9,
  ENTRA_EJE = norma([0.25, 1, 0.1]),
  ENTRA_ANGULO = -2.6;
/** The push of the hand: how much of the past it looks at, and the fastest it can be, in radians a second. */
const MEMORIA_MS = 90,
  PARADA_MS = 110,
  RAPIDO = 5;
/** Turning more than this in a frame, nobody sees the fine outline. */
const PRISA = 0.006;

interface Vuelo {
  va: number;
  readonly dura: number;
  readonly de: Q;
  readonly a: Q;
  /** What it turns on its own, on the way. */
  readonly angulo: number;
  readonly z0: number;
  readonly z1: number;
}
export type Giro = ReturnType<typeof crearGiro>;

export function crearGiro(camara: Camara, quieto: () => boolean) {
  const { cam, poner, bola, acercar } = camara;
  let impulso: V3 = [0, 0, 0],
    /** What the arrows still have to turn. */
    empuje: V3 = [0, 0, 0],
    vuelo: Vuelo | null = null,
    /** What the hand holds: the point of the ball under it, seen from here. */
    agarre: { p: V3; d: number; en: readonly [number, number] } | null = null,
    muestras: { readonly ms: number; readonly w: V3 }[] = [],
    zoomA = 0,
    ancla: readonly [number, number] | null = null,
    qAntes = cam.q;

  const girar = (w: V3): void => poner(girarQ(deVector(w), cam.q));
  /** Takes what is at `a` to `b`, both seen from here, and says how much it turned. */
  function llevarDe(a: V3, b: V3): V3 {
    const eje = cruz(a, b),
      l = largo(eje);
    if (l < 1e-9) return [0, 0, 0];
    const w = por(eje, angulo(a, b) / l);
    girar(w);
    return w;
  }
  const casa = (): Q => (ancha(cam) ? TUMBADA : DE_PIE);
  function parar(): void {
    // A flight that is cut does not go on to where it went.
    if (vuelo) zoomA = camara.zoom();
    vuelo = null;
    impulso = empuje = [0, 0, 0];
  }
  function volar(dura: number, angulo: number, z0: number, z1: number): void {
    parar();
    zoomA = z1;
    vuelo = { va: 0, dura, de: cam.q, a: casa(), angulo, z0, z1 };
    if (quieto()) vuelo.va = dura;
  }

  return {
    agarrado: () => agarre !== null,
    /** It goes so fast that nothing can be pointed at. */
    corre: () => vuelo !== null || largo(impulso) > 0.4,
    parar,
    empezar(): void {
      poner(casa());
      volar(ENTRA_S, ENTRA_ANGULO, 0, camara.zoomInicial());
    },
    /** Back to the village. */
    aCasa(): void {
      volar(1.1, 0, camara.zoom(), Math.max(camara.zoom(), camara.zoomInicial()));
    },
    /** `d` is how far apart two fingers are. */
    agarrar(x: number, y: number, d = 0): void {
      parar();
      zoomA = camara.zoom();
      muestras = [];
      agarre = { p: bola(x, y), d, en: [x, y] };
    },
    llevar(x: number, y: number, d = 0): void {
      if (!agarre) return;
      if (agarre.d && d) {
        zoomA = limitar(camara.zoom() + camara.pasoDe(d / agarre.d), 0, 1);
        acercar(zoomA);
      }
      const p = bola(x, y),
        ms = performance.now();
      muestras.push({ ms, w: llevarDe(agarre.p, p) });
      while (muestras.length > 2 && ms - muestras[0].ms > MEMORIA_MS) muestras.shift();
      agarre = { p, d, en: [x, y] };
    },
    /** With `quieta`, it stays where it is. */
    soltar(quieta = false): void {
      const [primera, ...resto] = muestras,
        fin = resto.at(-1)?.ms ?? 0;
      agarre = null;
      muestras = [];
      // The hand had stopped before letting go: it does not throw it.
      if (quieta || quieto() || !fin || performance.now() - fin > PARADA_MS) return;
      const dt = Math.max((fin - primera.ms) / 1000, 0.016),
        w = por(
          resto.reduce((s: V3, m) => suma(s, m.w), [0, 0, 0]),
          1 / dt,
        ),
        l = largo(w);
      impulso = l > RAPIDO ? por(w, RAPIDO / l) : w;
    },
    /** What is under the pointer stays under it. */
    rueda(x: number, y: number, cuanto: number): void {
      if (vuelo) parar();
      zoomA = limitar(zoomA + cuanto, 0, 1);
      ancla = [x, y];
    },
    /** The view goes over the ground, in pixels. */
    mover(dx: number, dy: number): void {
      if (vuelo) parar();
      const r = camara.radio();
      empuje = suma(empuje, [-dy / r, -dx / r, 0]);
    },
    /** Takes what is under (x, y) towards the middle, `cuanto` radians. */
    alCentro(x: number, y: number, cuanto: number): void {
      const eje = cruz(bola(x, y), bola(cam.W / 2, cam.H * 0.55)),
        l = largo(eje);
      if (l > 0.02) girar(por(eje, cuanto / l));
    },
    avanzar(dt: number): void {
      if (vuelo) {
        vuelo.va += dt;
        const u = limitar(vuelo.va / vuelo.dura, 0, 1),
          falta = (1 - u) ** 3,
          { de, a, angulo, z0, z1 } = vuelo;
        poner(girarQ(ejeAngulo(ENTRA_EJE, angulo * falta), mezclarQ(de, a, 1 - falta)));
        acercar(z0 + (z1 - z0) * escalon(0, 1, u));
        if (u >= 1) vuelo = null;
      }
      const falta = zoomA - camara.zoom();
      if (!vuelo && falta) {
        const donde = agarre?.en ?? ancla,
          p = donde && bola(...donde);
        acercar(
          Math.abs(falta) < 0.0005 || quieto()
            ? zoomA
            : camara.zoom() + falta * (1 - Math.exp(-dt * 12)),
        );
        // Under the sky there is nothing to keep in its place.
        const q = donde && bola(...donde);
        if (p && q && p[2] > 0.25 && q[2] > 0.25) llevarDe(p, q);
        // The hand holds the same ground, that is now at another point of the ball.
        if (agarre && q) agarre = { ...agarre, p: q };
      }
      if (largo(empuje) > 1e-5) {
        const parte = largo(empuje) < 0.001 || quieto() ? 1 : 1 - Math.exp(-dt * 14);
        girar(por(empuje, parte));
        empuje = por(empuje, 1 - parte);
      }
      const l = largo(impulso);
      if (l && !agarre) {
        girar(por(impulso, dt));
        // It slows down little by little, and a bit more at the end: it lands, it does not drag on.
        const queda = Math.exp(-dt * 1.35) - (dt * 0.05) / l;
        impulso = l * queda > 0.004 ? por(impulso, queda) : [0, 0, 0];
      }
      const gruesa = cam.E < 0.6 || girado(qAntes, cam.q) > PRISA;
      qAntes = cam.q;
      // The fine outline comes back as soon as it slows down.
      if (gruesa !== cam.gruesa) {
        cam.gruesa = gruesa;
        cam.ver++;
      }
    },
  };
}
