/* What moves with the wind: boats, waves, the ships of the neighbours and the smoke. */
import { azar } from '../../../drawings/azar';
import { crearActor, type Actor } from './actor';
import type { Camara } from './camara';
import { bocaDeHumo } from './dibujo-casa';
import type { TallerDePapel } from './papel';
import type { DePie } from './piezas';
import type { Recortes } from './recortes';
import { AGUA_H, alturaDe } from './suelo';
import type { Papel } from './tipos';

/** In a big town only some of the chimneys are lit. */
const CHIMENEAS = 24,
  VOLUTAS = 3;

/** All of them at the moment t, for what stands now. */
export function moverConElViento(
  t: number,
  { agua, vecinos }: Papel,
  orden: readonly DePie[],
  camara: Camara,
  recortes: Recortes,
  { listo }: TallerDePapel,
): Actor[] {
  const r: Actor[] = [];
  for (const b of agua.barcos) {
    const x = b.x + Math.sin(t * 0.35 + b.x) * 26,
      inclina = Math.sin(t * 1.3 + b.z) * 0.045;
    r.push(crearActor(camara, listo(recortes.barco()), { x, z: b.z, h: AGUA_H + 2 }, { inclina }));
  }
  agua.olas.forEach((o, k) => {
    const x = o.x + Math.sin(t * 0.9 + k * 1.7) * 9,
      h = AGUA_H + 1 + Math.sin(t * 1.8 + k) * 1.2;
    r.push(crearActor(camara, listo(recortes.ola(o.l)), { x, z: o.z + 30, h }));
  });
  for (const v of vecinos) {
    const suelo = alturaDe(v.nivel),
      x = v.x + Math.sin(t * 0.5 + v.cual) * 10,
      h = suelo + 7 + Math.sin(t * 1.7 + v.cual) * 4,
      inclina = Math.sin(t * 0.9 + v.cual) * 0.05;
    r.push(
      crearActor(camara, listo(recortes.vecino(v.cual)), { x, z: v.z, h }, { suelo, inclina }),
    );
  }
  const casas = orden.filter(({ p, anim }) => p.tipo === 'casa' && !anim),
    cada = Math.ceil(casas.length / CHIMENEAS);
  casas.forEach(({ p, h }, n) => {
    if (n % cada || p.tipo !== 'casa') return;
    const [hx, hy] = bocaDeHumo(p.casa);
    for (let k = 0; k < VOLUTAS; k++) {
      const u = (t * 0.17 + k / VOLUTAS + azar(p.casa.id)) % 1,
        lugar = {
          x: p.x + hx + Math.sin(u * 5 + k) * 6 + u * 20,
          z: p.z - 1,
          h: h - hy + u * 64 + 6,
        };
      r.push(
        crearActor(camara, listo(recortes.voluta(Math.floor(u * 3.99))), lugar, {
          alfa: Math.min(1, Math.sin(u * Math.PI) * 1.8),
          inclina: u * 2,
        }),
      );
    }
  });
  return r;
}
