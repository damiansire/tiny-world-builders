/* What no stamp can be, because it bends with the world: bridges, piers and steps. */
import { azar, limitar } from '../../../drawings/azar';
import { TINTA, salePasado } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { ALZA, C, mezcla, vecina } from './mapa';
import type { Plano } from './plano';
import { COLOR_SOMBRA } from './sellos';
import type { Tiempos } from './tiempos';
import type { Desnivel, Lienzo, Puente, Punto3 } from './tipos';

const TABLAS = ['#d49a64', '#c48955', '#dca873'],
  VIGA = '#8a5a3c',
  POSTE = '#b97c4c',
  BARANDA = '#e8b984';
/** How much it goes over each shore. */
const APOYA = { h: 16, v: 14 };

/** How high the deck is at a place of it, over the plain. */
export function altoDelPuente(q: Puente, u: number, v: number): number {
  const base = q.nivel * ALZA;
  if (q.tipo === 'muelle') return base + 5;
  const largo = q.tipo === 'h' ? q.i1 - q.i0 : q.j1 - q.j0,
    a = APOYA[q.tipo],
    desde = (q.tipo === 'h' ? q.i0 : q.j0) * C - a,
    t = ((q.tipo === 'h' ? u : v) - desde) / ((largo + 1) * C + 2 * a);
  if (t < 0 || t > 1) return base;
  const arco = q.tipo === 'h' ? Math.min(40, 14 + largo * 8) : Math.min(24, 10 + largo * 5);
  return base + 3 + arco * Math.sin(Math.PI * t);
}

export type Puentes = ReturnType<typeof crearPuentes>;

export function crearPuentes(
  { cam, P, en, sitios, sumar, poligono }: Camara,
  { suelto }: Plano,
  tiempos: Tiempos,
  quieto: () => boolean,
) {
  function cara(ctx: Lienzo, puntos: readonly Punto3[], color: string, linea = 1.8): void {
    poligono(ctx, sitios(puntos), false);
    ctx.lineJoin = 'round';
    ctx.lineWidth = linea * cam.S * 1.3;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
  }
  /** Some of them that do not cross each other, all at once. */
  function varas(
    ctx: Lienzo,
    todas: readonly (readonly Punto3[])[],
    color: string,
    ancho: number,
  ): void {
    ctx.beginPath();
    for (const puntos of todas)
      sitios(puntos, true).forEach((p, k) => {
        en(...p);
        if (k) ctx.lineTo(P.x, P.y);
        else ctx.moveTo(P.x, P.y);
      });
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = (ancho + 3.6) * cam.S;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
    ctx.lineWidth = ancho * cam.S;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  /** The planks when all of them are in their place, by tone. */
  function tablas(ctx: Lienzo, todas: readonly (readonly Punto3[])[], suyo: number): void {
    const trazar = (cuales: readonly (readonly Punto3[])[]): void => {
      ctx.beginPath();
      for (const puntos of cuales) sumar(ctx, sitios(puntos), false);
    };
    trazar(todas);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 1.8 * cam.S * 1.3;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
    for (const color of TABLAS) {
      trazar(todas.filter((_, k) => tono(k, suyo) === color));
      ctx.fillStyle = color;
      ctx.fill();
    }
    // The line between two of them.
    trazar(todas);
    ctx.lineWidth /= 2;
    ctx.stroke();
  }
  function sombra(ctx: Lienzo, puntos: readonly Punto3[]): void {
    ctx.globalAlpha = 0.24;
    poligono(ctx, sitios(puntos));
    ctx.fillStyle = COLOR_SOMBRA;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const tono = (k: number, suyo: number): string => TABLAS[Math.floor(azar(k * 3.7 + suyo) * 3)];

  /** Both kinds are the same bridge: `en3` says where a place along it, across it and over it is. */
  function pintarDeck(ctx: Lienzo, q: Puente, delante: boolean): void {
    const largo = q.tipo === 'h',
      a = largo ? q.i0 * C - APOYA.h : q.j0 * C - APOYA.v,
      b = largo ? (q.i1 + 1) * C + APOYA.h : (q.j1 + 1) * C + APOYA.v,
      c0 = largo ? q.j0 * C + 4 : q.i0 * C + 3,
      c1 = largo ? (q.j1 + 1) * C - 2 : (q.i1 + 1) * C - 3,
      suyo = largo ? q.i0 : q.j0;
    const n = Math.max(6, Math.round((b - a) / 15)),
      h = q.nivel * ALZA,
      edad = quieto() ? 9 : tiempos.edad(q.clave);
    const alto = (x: number) => (largo ? altoDelPuente(q, x, 0) : altoDelPuente(q, 0, x)),
      en3 = (x: number, lado: number, z: number): Punto3 => (largo ? [x, lado, z] : [lado, x, z]);
    const lugar = (k: number) => mezcla(a, b, k / n);
    const baranda = (lado: number): void => {
      if (edad < 0.8) return;
      const postes = Array.from({ length: Math.floor(n / 3) + 1 }, (_, k): Punto3[] => {
        const x = mezcla(a + 3, b - 3, (3 * k) / n);
        return [en3(x, lado, alto(x)), en3(x, lado, alto(x) + 25)];
      });
      // Like its planks: at the horizon the posts of one that goes away from us are one over the other.
      if (largo) varas(ctx, postes, POSTE, 4);
      else for (const poste of postes.reverse()) varas(ctx, [poste], POSTE, 4);
      const arriba = Array.from({ length: n + 1 }, (_, k) =>
        en3(lugar(k), lado, alto(lugar(k)) + 26),
      );
      varas(ctx, [arriba], BARANDA, 4.4);
    };
    if (delante) {
      baranda(c0 + 2);
      return;
    }
    const s = largo ? [26, -12, -6] : [18, 14, -14],
      p = h - 9;
    sombra(
      ctx,
      largo
        ? [
            [a + s[0], c0 + s[1], p],
            [b + s[1], c0 + s[1], p],
            [b + 4, c1 + s[2], p],
            [a + 40, c1 + s[2], p],
          ]
        : [
            [c0 + s[0], a + s[1], p],
            [c1 + 22, a + s[1], p],
            [c1 + 22, b + s[2], p],
            [c0 + s[0], b + s[2], p],
          ],
    );
    // The beam that is seen from the front.
    const viga = (): void => {
      if (edad < 0.7) return;
      const orilla = largo ? Array.from({ length: n + 1 }, (_, k) => lugar(k)) : [];
      const puntos: Punto3[] = largo
        ? [
            ...orilla.map((x): Punto3 => [x, c0, alto(x)]),
            ...orilla.reverse().map((x): Punto3 => [x, c0, alto(x) - 11]),
          ]
        : [
            [c0, a, alto(a)],
            [c1, a, alto(a)],
            [c1, a, alto(a) - 8],
            [c0, a, alto(a) - 8],
          ];
      cara(ctx, puntos, VIGA, 2);
    };
    if (largo) viga();
    const tabla = (k: number, cae: number): Punto3[] => {
      const x0 = lugar(k),
        x1 = lugar(k + 1),
        z0 = alto(x0) + cae,
        z1 = alto(x1) + cae;
      return [en3(x0, c0, z0), en3(x1, c0, z1), en3(x1, c1, z1), en3(x0, c1, z0)];
    };
    // One that goes away from us folds behind its own arch at the horizon: its planks hide each other.
    if (largo && edad > 0.75)
      tablas(
        ctx,
        Array.from({ length: n }, (_, k) => tabla(k, 0)),
        suyo,
      );
    // The planks fall in their place from the middle to the shores, the farthest first.
    else
      for (let k = n - 1; k >= 0; k--) {
        const llega = limitar((edad / 0.75) * 1.6 - Math.abs((k + 0.5) / n - 0.5) * 1.2, 0, 1);
        if (llega <= 0) continue;
        cara(ctx, tabla(k, 60 * (1 - salePasado(llega))), tono(k, suyo));
      }
    if (largo) baranda(c1 - 1);
    else {
      viga();
      baranda(c0 + 2);
      baranda(c1 - 2);
    }
  }
  function pintarMuelle(ctx: Lienzo, q: Puente): void {
    const suyas = new Set(q.celdas.map((c) => c.c)),
      h = q.nivel * ALZA + 5,
      cae = quieto() ? 0 : 40 * (1 - tiempos.crece(q.clave, 0.4));
    for (const { i, j, c } of [...q.celdas].sort((a, b) => b.j - a.j)) {
      const u0 = i * C,
        u1 = u0 + C,
        z = h + cae;
      for (let k = 2; k >= 0; k--) {
        const a = j * C + (k * C) / 3,
          b = a + C / 3;
        cara(
          ctx,
          [
            [u0, a, z],
            [u1, a, z],
            [u1, b, z],
            [u0, b, z],
          ],
          tono(k, c),
        );
      }
      if (suyas.has(vecina(c, 3))) continue;
      const v = j * C;
      cara(
        ctx,
        [
          [u0, v, h],
          [u1, v, h],
          [u1, v, h - 8],
          [u0, v, h - 8],
        ],
        VIGA,
        2,
      );
      varas(
        ctx,
        [u0 + 6, u1 - 6].map((u): Punto3[] => [
          [u, v, h - 14],
          [u, v, h + 9],
        ]),
        POSTE,
        6,
      );
    }
  }

  return {
    /** With `delante`, only the rail that goes in front of whoever is crossing. */
    puente(ctx: Lienzo, q: Puente, delante: boolean): void {
      suelto(ctx);
      if (q.tipo === 'muelle') pintarMuelle(ctx, q);
      else pintarDeck(ctx, q, delante);
    },
    /** Steps cut from the wall down to the path below. */
    escalera(ctx: Lienzo, e: Desnivel, clave: string): void {
      suelto(ctx);
      const niveles = e.de - e.a,
        n = 5 * niveles,
        largo = Math.min(48, 34 + 8 * niveles),
        base = e.a * ALZA,
        x = quieto() ? 1 : tiempos.crece(clave, 0.5);
      for (let k = 0; k < n; k++) {
        const h = base + (niveles * ALZA * (n - k) * x) / (n + 0.4),
          a = (largo * k) / n,
          b = (largo * (k + 1)) / n;
        let [u0, u1, v0, v1] = [e.i * C + 4, (e.i + e.n) * C - 4, e.j * C + 5 - b, e.j * C + 5 - a];
        if (e.d !== 3) {
          const derecha = e.d === 0,
            u = derecha ? (e.i + 1) * C - 5 : e.i * C + 5;
          [u0, u1] = derecha ? [u + a, u + b] : [u - b, u - a];
          [v0, v1] = [e.j * C + 5, (e.j + e.n) * C - 5];
        }
        cara(
          ctx,
          [
            [u0, v0, h],
            [u1, v0, h],
            [u1, v0, base],
            [u0, v0, base],
          ],
          '#c3a79a',
        );
        cara(
          ctx,
          [
            [u0, v0, h],
            [u1, v0, h],
            [u1, v1, h],
            [u0, v1, h],
          ],
          k % 2 ? '#f4e6cf' : '#eadbc6',
        );
      }
    },
  };
}
