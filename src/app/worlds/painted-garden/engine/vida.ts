/* Who lives in the garden: Angie and the ships. They walk between the things, and the grass knows it. */
import type { Motas } from './aire/motas';
import { crearAngie } from './angie';
import { claveDeCasa } from './cosas';
import { ovalo } from './dibujos/solido';
import type { Estampas } from './estampas';
import type { Mundo } from './mundo';
import { crearNaves } from './naves';
import type { Paseo } from './paseo';
import { LARGA, type Prado } from './pasto/prado';
import type { Pisadas } from './pasto/viento';
import type { Vivas } from './pasto/vivas';
import { CZ } from './suelo';
import { POLVO } from './surgir';
import type { Tiempos } from './tiempos';
import type { Lienzo } from './tipos';

/** Somebody to draw. What has more `orden` goes in front. */
export interface Alguien {
  readonly orden: number;
  dibujar(ctx: Lienzo): void;
}

export function crearVida(
  mundo: Mundo,
  paseo: Paseo,
  prado: Prado,
  {
    estampas,
    tiempos,
    motas,
    pisadas,
    vivas,
  }: {
    readonly estampas: Estampas;
    readonly tiempos: Tiempos;
    readonly motas: Motas;
    readonly pisadas: Pisadas;
    readonly vivas: Vivas;
  },
) {
  const angie = crearAngie(paseo),
    naves = crearNaves(mundo, estampas, ({ id, x, y }) => {
      motas.polvo(x, seVe(x, y), 8, POLVO);
      tiempos.sacudir(claveDeCasa(id), 0.7);
    });
  const seVe = (x: number, y: number): number => y - paseo.piso(x, y) * CZ;

  function dibujarAngie(ctx: Lienzo): void {
    const { x, y } = angie.ella;
    ctx.save();
    ctx.translate(x, seVe(x, y));
    angie.dibujar(ctx);
    ctx.restore();
    if (prado.hayEn(x, y) === LARGA) vivas.delante(ctx, x, y, 22);
  }
  return {
    angie,
    naves,
    vivir(dt: number, quieto: boolean): void {
      angie.vivir(dt, quieto);
      const { x, y } = angie.ella;
      if (prado.hayEn(x, y)) pisadas.pisar(x, y, 30, 0.8);
      naves.vivir(dt, quieto);
      for (const n of naves.todas()) if (n.estado === 'vive') pisadas.pisar(n.x, n.y, 34, 0.5);
    },
    sombras(ctx: Lienzo): void {
      ctx.fillStyle = 'rgba(27,42,94,.36)';
      const sombra = (x: number, y: number, z: number, r: number): void => {
        const e = 1 / (1 + z / 160);
        ovalo(ctx, x + 5 + z * 0.3, seVe(x, y) + 2 + z * 0.16, r * e, 9 * e);
        ctx.fill();
      };
      sombra(angie.ella.x, angie.ella.y, 0, 17);
      for (const { x, y, z } of naves.todas()) sombra(x, y, z, 19);
    },
    todos: (): readonly Alguien[] => [
      { orden: angie.ella.y, dibujar: dibujarAngie },
      ...naves.todas().map((n) => ({
        // The one that flies goes over the ones that are in front.
        orden: n.y + (n.z > 20 ? 400 : 0),
        dibujar(ctx: Lienzo): void {
          ctx.translate(n.x, seVe(n.x, n.y) - n.z * CZ);
          naves.dibujar(ctx, n);
        },
      })),
    ],
    destruir: angie.destruir,
  };
}
