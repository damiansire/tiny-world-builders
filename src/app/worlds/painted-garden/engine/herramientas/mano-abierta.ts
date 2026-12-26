/* The open hand builds nothing: it combs the grass and touches what it finds. */
import { cosaEn, type Punta } from '../apuntar';
import { BRIZNAS } from '../pasto/tintas';
import { CP, CZ, NIVEL, R, en } from '../suelo';
import { POLVO, hojasDe } from '../surgir';
import type { Taller } from './herramienta';

/** Between two steps of a fast hand. */
const PASO = 34;

export function crearManoAbierta({ mundo, vista }: Taller) {
  const { angie, motas, naves, ondas, paseo, tiempos } = vista;
  const seVePiso = (x: number, y: number): number => y - paseo.piso(x, y) * CZ;

  function saludarA({ x, sy }: Punta): boolean {
    const ella = angie.ella;
    if (Math.hypot(x - ella.x, sy - seVePiso(ella.x, ella.y) + 26) < 32) {
      angie.saludar();
      return true;
    }
    const nave = naves.todas().find((n) => Math.hypot(x - n.x, sy - seVePiso(n.x, n.y) + 18) < 27);
    if (!nave) return false;
    naves.asustar(nave);
    motas.polvo(nave.x, seVePiso(nave.x, nave.y), 7, POLVO);
    return true;
  }
  return {
    tocar(q: Punta): void {
      vista.apurar(1400);
      if (saludarA(q)) return;
      const cosa = cosaEn(vista.cosas(), q);
      if (cosa) {
        tiempos.sacudir(cosa.clave);
        if (cosa.tipo === 'planta') motas.hojas(q.x, q.sy, 12, hojasDe(cosa));
        else motas.polvo(cosa.x, cosa.sy + 40, 6, POLVO);
        return;
      }
      if (Math.hypot(q.x, q.y) > R) return;
      if (en(mundo.terreno(), q.x, q.y) < NIVEL) {
        motas.gotas(q.x, q.sy, 12);
        return;
      }
      ondas.echar(q.x, q.y, 8, 330);
      motas.hojas(q.x, q.sy, 7, BRIZNAS);
    },
    /** From one place to the other: the grass lies down the way the hand goes. */
    peinar(de: Punta, a: Punta, radio: number): void {
      const vx = a.x - de.x,
        vy = (a.y - de.y) / CP,
        v = Math.hypot(vx, vy);
      if (v <= 1) return;
      const cuantos = Math.min(24, Math.ceil(v / PASO)),
        fuerza = Math.min(0.95, 0.35 + v / 40);
      for (let k = 1; k <= cuantos; k++) {
        const u = k / cuantos;
        vista.pisadas.pisar(
          de.x + (a.x - de.x) * u,
          de.y + (a.y - de.y) * u,
          radio,
          fuerza,
          (vx / v) * 1.3,
          (vy / v) * 1.3,
        );
      }
    },
  };
}
