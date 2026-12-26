/* The round house: a mushroom with a door. */
import { TAU, TINTA, poligono } from '../../../../drawings/pincel';
import { PISO, ZOCALO, radioDe } from '../porte';
import { CP, CZ } from '../suelo';
import type { Casa, Lienzo, Punto } from '../tipos';
import { MADERA, puerta, ventana, type Pieza } from './pared';
import { caja, enSombra, figura, girar, ovalo } from './solido';

const PARED = '#f7e6c6';
/** The spots of the cap: around it, how high, and how big. The angles are in degrees. */
const LUNARES = [
  [200, 34, 0.2],
  [262, 58, 0.17],
  [325, 30, 0.19],
  [20, 40, 0.2],
  [80, 24, 0.17],
  [135, 42, 0.19],
  [165, 12, 0.13],
  [50, 6, 0.12],
  [105, 60, 0.12],
  [290, 8, 0.12],
  [240, 14, 0.13],
] as const;

export function piezasDeHongo({ id, ancho, pisos, giro }: Casa): readonly Pieza[] {
  const r = radioDe(ancho),
    piezas: Pieza[] = [
      {
        x: 0,
        y: 0,
        dibujar(ctx) {
          ovalo(ctx, 0, 0, r + 11);
          figura(ctx, '#b9a37d');
          ovalo(ctx, 0, -5, r + 11);
          figura(ctx, '#dccaa6', 2.2);
        },
      },
    ];
  for (let piso = 0; piso < pisos; piso++) piezas.push(...pisoDe(r, piso, giro));
  const base = ZOCALO + pisos * PISO - 3,
    alto = 34 + ancho * 0.2;
  piezas.push({
    x: 0,
    y: -base * CZ - alto * 0.4,
    dibujar: (ctx) => gorro(ctx, r + 20, base, alto, giro + id * 37),
  });
  const [x, y] = girar(giro)(ancho * 0.2, -ancho * 0.12, base + alto * 0.7);
  piezas.push({
    x,
    y,
    humo: true,
    dibujar(ctx) {
      const z = -y / CZ;
      caja(ctx, girar(), [x - 7, x + 7], [-6, 6], [z - 20, z + 16], '#c48f6c');
      ovalo(ctx, x, y - 16 * CZ, 4.5);
      ctx.fillStyle = TINTA;
      ctx.fill();
    },
  });
  return piezas;
}

function pisoDe(r: number, piso: number, giro: number): readonly Pieza[] {
  const z = ZOCALO + piso * PISO,
    y = -z * CZ,
    alto = PISO * CZ;
  /** Round: its back goes over the top of the floor below. */
  const muro = (ctx: Lienzo): void => {
    ctx.beginPath();
    ctx.ellipse(0, y, r, r * CP, 0, 0, Math.PI);
    ctx.lineTo(-r, y - alto);
    ctx.ellipse(0, y - alto, r, r * CP, 0, Math.PI, TAU);
    ctx.closePath();
  };
  const piezas: Pieza[] = [
    {
      x: 0,
      y: y - alto / 2,
      dibujar(ctx) {
        muro(ctx);
        figura(ctx, enSombra(PARED, 0.66));
        ctx.save();
        muro(ctx);
        ctx.clip();
        ctx.fillStyle = enSombra(PARED, 0.86);
        ovalo(ctx, -r * 0.78, y + r * 0.2, r * 0.5, alto * 2.4);
        ctx.fill();
        ctx.fillStyle = 'rgba(84,54,95,.22)';
        ovalo(ctx, r * 0.95, y + r * 0.2, r * 0.42, alto * 2.4);
        ctx.fill();
        ctx.restore();
      },
    },
  ];
  // What is on the wall goes around with it.
  const enElMuro = (grados: number, que: typeof puerta): void => {
    const a = ((grados - giro) * Math.PI) / 180,
      qx = Math.sin(a) * r,
      qy = Math.cos(a) * r * CP - z * CZ;
    piezas.push({
      x: qx,
      y: qy - 14,
      dibujar(ctx) {
        ctx.save();
        ctx.transform(Math.cos(a), -Math.sin(a) * CP, 0, CZ, qx, qy);
        que(ctx, 'hongo');
        ctx.restore();
      },
    });
  };
  const alLado = piso === 0 ? 52 : 58;
  enElMuro(-alLado, ventana);
  if (piso > 0) enElMuro(0, ventana);
  enElMuro(alLado, ventana);
  if (piso === 0) enElMuro(0, puerta);
  else
    piezas.push({
      x: 0,
      y,
      dibujar(ctx) {
        ctx.beginPath();
        ctx.ellipse(0, y + 1, r + 3, (r + 3) * CP, 0, 0, Math.PI);
        ctx.ellipse(0, y - 4, r + 3, (r + 3) * CP, 0, Math.PI, 0, true);
        ctx.closePath();
        figura(ctx, MADERA, 2);
      },
    });
  return piezas;
}

/** A cap of radius `r` from the height `z`. `vuelta` is how much its spots are turned, in degrees. */
function gorro(ctx: Lienzo, r: number, z: number, alto: number, vuelta: number): void {
  const y = -z * CZ,
    ry = Math.hypot(r * CP, alto * CZ);
  const forma = (): void => {
    ctx.beginPath();
    ctx.ellipse(0, y, r, r * CP, 0, 0, Math.PI);
    ctx.ellipse(0, y, r, ry, 0, Math.PI, TAU);
    ctx.closePath();
  };
  forma();
  figura(ctx, '#d9603f', 2.6);
  ctx.save();
  forma();
  ctx.clip();
  ctx.fillStyle = '#b5472f';
  ctx.beginPath();
  ctx.rect(-r - 5, y - ry - 5, r * 2 + 10, ry * 2 + r);
  ctx.ellipse(-r * 0.12, y - r * 0.17, r, ry * 0.98, 0, 0, TAU, true);
  ctx.fill('evenodd');
  ctx.fillStyle = '#e8794f';
  ovalo(ctx, -r * 0.2, y - ry * 0.3, r * 0.7, ry * 0.62, -0.2);
  ctx.fill();
  ctx.fillStyle = '#f39468';
  ovalo(ctx, -r * 0.3, y - ry * 0.44, r * 0.42, ry * 0.36, -0.3);
  ctx.fill();
  for (const [grados, altura, radio] of LUNARES) lunar(grados + vuelta, altura, radio);
  ctx.restore();

  /** A round spot on a dome: seen from the side, it is thinner. */
  function lunar(grados: number, altura: number, radio: number): void {
    const g = (grados * Math.PI) / 180,
      e = (altura * Math.PI) / 180,
      [cg, sg, ce, se] = [Math.cos(g), Math.sin(g), Math.cos(e), Math.sin(e)],
      afuera = [ce * cg, ce * sg, se],
      alLado = [-sg, cg, 0],
      arriba = [-se * cg, -se * sg, ce];
    const puntos = Array.from({ length: 16 }, (_, k): Punto => {
      const a = (k / 16) * TAU,
        [dx, dy, dz] = afuera.map(
          (n, i) =>
            Math.cos(radio) * n +
            Math.sin(radio) * (Math.cos(a) * alLado[i] + Math.sin(a) * arriba[i]),
        );
      return [dx * r, dy * r * CP - (z + dz * alto) * CZ];
    });
    poligono(ctx, puntos);
    ctx.fillStyle = enSombra('#fff4e2', 0.72 - afuera[0] * 0.16 - afuera[1] * 0.14);
    ctx.fill();
  }
}
