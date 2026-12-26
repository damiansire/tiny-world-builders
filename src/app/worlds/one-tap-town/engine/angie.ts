/* Angie walks the paths. At each piece she chooses where to go on, and at the end of a path she turns back. */
import { limitar } from '../../../drawings/azar';
import { dibujarAngie } from '../../../drawings/gente';
import { TAU } from '../../../drawings/pincel';
import { pisada } from './camino';
import { altura, ver } from './mapa';
import type { PiezaVista } from './oleada';
import { celdaEn, celdas } from './tablero';
import type { Lienzo } from './tipos';

/** Units in a second, and how long a piece is for her. */
const PASO = 62,
  LARGO = 100;
/** Every angle that she can be seen from. */
const YAW_MAX = 60,
  CADA_YAW = 5;
const CASA = 113;

export function crearAngie(vistas: readonly PiezaVista[]) {
  const a = {
    /** The piece where she is, the one she comes from and the one she goes to (-1: nowhere). */
    en: CASA,
    de: -1,
    va: -1,
    /** How much of the piece is behind her. */
    t: 0.5,
    x: celdas[CASA].x,
    y: celdas[CASA].y,
    h: 0,
    yaw: 30,
    paso: 0,
    espera: 1.5,
    salta: -9,
    /** She will stop in the middle of this piece. */
    para: false,
    yaMiro: false,
  };
  const esCamino = (i: number): boolean => i >= 0 && vistas[i].d.que === 'camino';
  /** Any of the paths that go on, but not back if there is another one. */
  function proxima(i: number, de: number): number {
    const van = vistas[i].d.conecta.map((k) => celdas[i].lados[k]).filter(esCamino),
      otras = van.filter((j) => j !== de);
    return otras.length ? otras[Math.floor(Math.random() * otras.length)] : (van[0] ?? -1);
  }
  /** Her path is not there any more: to the nearest one. */
  function buscarCamino(t: number): boolean {
    if (esCamino(a.en)) return true;
    let mejor = -1,
      menos = Infinity;
    for (const { c, d } of vistas) {
      const lejos = Math.hypot(c.x - a.x, c.y - a.y);
      if (d.que === 'camino' && lejos < menos) [mejor, menos] = [c.id, lejos];
    }
    if (mejor < 0) {
      a.h = altura(Math.max(1, vistas[celdaEn(a.x, a.y)?.id ?? a.en].d.nivel));
      return false;
    }
    Object.assign(a, { en: mejor, de: -1, va: -1, t: 0.5, salta: t });
    return true;
  }
  function caminar(dt: number): void {
    const seCorto = a.t < 0.5 && a.va >= 0 && !vistas[a.en].d.conecta.includes(celdas[a.en].lados.indexOf(a.va)); // prettier-ignore
    if (a.va < 0 || seCorto) a.va = proxima(a.en, a.de);
    if (a.va < 0) {
      a.espera = 2;
      return;
    }
    a.t += (dt * PASO) / LARGO;
    a.paso += dt * PASO * 0.13;
    if (a.t >= 1) {
      if (!esCamino(a.va)) {
        Object.assign(a, { va: -1, de: -1, t: 0.5 });
        return;
      }
      Object.assign(a, { de: a.en, en: a.va, t: 0, para: Math.random() < 0.12, yaMiro: false });
      a.va = proxima(a.en, a.de);
    }
    if (a.t < 0.45) return;
    if (a.para) Object.assign(a, { para: false, espera: 1.5 + Math.random() * 3 });
    // The path ends here: she looks at it for a moment, and goes back.
    if (a.va === a.de && !a.yaMiro) Object.assign(a, { yaMiro: true, espera: 1.6 });
  }

  let pedidos = -YAW_MAX;
  return {
    /** The piece she is on: she is drawn with it. */
    en: () => a.en,
    y: () => a.y,
    festejar(t: number): void {
      a.salta = t;
    },
    /** Each angle is a picture that takes a moment to load: one in each frame, before it is needed. */
    pedirPoses(ctx: Lienzo): void {
      if (pedidos > YAW_MAX) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 0, 0);
      ctx.clip();
      dibujarAngie(ctx, { yaw: pedidos, paso: 0 });
      ctx.restore();
      pedidos += CADA_YAW;
    },
    mover(dt: number, t: number): void {
      if (!buscarCamino(t)) return;
      if (a.espera > 0) {
        a.espera -= dt;
        a.yaw += (Math.sin(t * 0.7) * 35 - a.yaw) * dt * 2;
      } else caminar(dt);
      const c = celdas[a.en],
        lado = (j: number) => (j < 0 ? -1 : c.lados.indexOf(j)),
        vuelve = a.va >= 0 && a.va === a.de && a.t > 0.5,
        [x, y, h] = pisada(c, vistas[a.en].d, lado(a.de), lado(a.va), vuelve ? 1 - a.t : a.t),
        [dx, dy] = [x - a.x, y - a.y];
      if (Math.abs(dx) + Math.abs(dy) > 0.05) {
        const deLado = Math.abs(dx) > Math.abs(dy) * 0.35 ? 1 : 0.35;
        a.yaw += (limitar(dx * 60, -1, 1) * 48 * deLado - a.yaw) * Math.min(1, dt * 7);
      }
      Object.assign(a, { x, y, h });
    },
    /** The world is still, but what is under her feet may change. */
    parar(t: number): void {
      if (!buscarCamino(t)) return;
      const { x, y } = celdas[a.en];
      Object.assign(a, { x, y, h: pisada(celdas[a.en], vistas[a.en].d, -1, -1, 0.5)[2] });
    },
    dibujar(ctx: Lienzo, t: number): void {
      const [x, y] = ver(a.x, a.y, a.h),
        s = (t - a.salta) / 0.45,
        salta = s >= 0 && s < 1 ? Math.sin(s * Math.PI) * 22 : 0;
      ctx.fillStyle = 'rgba(58,50,118,0.3)';
      ctx.beginPath();
      ctx.ellipse(x + 5, y, 17, 7, 0, 0, TAU);
      ctx.fill();
      ctx.save();
      ctx.translate(x, y - salta);
      ctx.scale(0.74, 0.74);
      dibujarAngie(ctx, a);
      ctx.restore();
    },
  };
}
export type Angie = ReturnType<typeof crearAngie>;
