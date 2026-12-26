/* Angie: she walks along the paths, stops to look at us, and goes to try every new path. */
import { TAU } from '../../../drawings/pincel';
import { figura, ovalo, vara } from './dibujos/solido';
import { azar, mez } from './numeros';
import type { Paseo } from './paseo';
import { crearRetratos } from './retratos';
import { CP, lejos } from './suelo';
import type { Casa, Lienzo, Lugar } from './tipos';

/** How fast she walks, how many steps that is, and how long a jump and a greeting take. */
const VELOCIDAD = 58,
  PASOS = 9,
  SALTO_S = 0.62,
  SALUDO_S = 1.5;
/** How far she goes for a walk. */
const CERCA = 160,
  LEJOS = 620;
/** The turn from one angle to another by the short side. In degrees. */
const girar = (de: number, a: number): number => ((((a - de) % 360) + 540) % 360) - 180;

export type Angie = ReturnType<typeof crearAngie>;
export function crearAngie(paseo: Paseo) {
  const retratos = crearRetratos();
  const ella = { x: 14, y: -330, yaw: 20 };
  let ruta: Lugar[] = [],
    /** How much she is walking, from 0 to 1, and where her feet are. */
    anda = 0,
    paso = 0,
    espera = 1.2,
    paseos = 0,
    ahora = 0,
    salto = -9,
    saludo = -9;

  function caminar(dt: number): void {
    const { x, y } = ruta[0],
      dx = x - ella.x,
      dy = (y - ella.y) / CP,
      falta = Math.hypot(dx, dy);
    paso += dt * PASOS;
    if (falta < VELOCIDAD * dt + 2) {
      ruta.shift();
      if (!ruta.length) espera = 1.6 + azar(++paseos, 81) * 2.6;
      return;
    }
    ella.x += (dx / falta) * VELOCIDAD * dt;
    ella.y += (dy / falta) * VELOCIDAD * dt * CP;
    const hacia = (Math.atan2(dx, dy) * 180) / Math.PI;
    ella.yaw += girar(ella.yaw, hacia) * Math.min(1, dt * 7);
  }
  function salirDePaseo(): void {
    const lugares = paseo.lugares(),
      aMano = lugares.filter((p) => {
        const d = lejos(p.x, p.y, ella.x, ella.y);
        return d > CERCA && d < LEJOS;
      }),
      donde = aMano.length ? aMano : lugares;
    espera = 2;
    if (donde.length) ruta = paseo.ruta(ella, donde[Math.floor(azar(++paseos, 82) * donde.length)]);
  }

  return {
    ella,
    vivir(dt: number, quieto: boolean): void {
      retratos.pedirUno();
      ahora += dt;
      anda = mez(anda, ruta.length ? 1 : 0, Math.min(1, dt * 8));
      if (ruta.length) {
        if (quieto) {
          // She is already there.
          const { x, y } = ruta[ruta.length - 1];
          Object.assign(ella, { x, y });
          ruta = [];
        } else caminar(dt);
        return;
      }
      ella.yaw += girar(ella.yaw, 0) * Math.min(1, dt * 4);
      espera -= dt;
      if (espera < 0 && !quieto) salirDePaseo();
    },
    ir(hasta: Lugar): void {
      ruta = paseo.ruta(ella, hasta);
    },
    /** A house is born where she was. */
    apartar({ x, y, ancho }: Casa): void {
      if (lejos(x, y, ella.x, ella.y) > ancho * 0.6) return;
      ruta = [{ x: x + (ella.x < x ? -1 : 1) * ancho * 0.85, y: y + ancho * 0.35 }];
    },
    saludar(): void {
      salto = saludo = ahora;
      ruta = [];
      espera = 2.4;
    },
    dibujar(ctx: Lienzo): void {
      const g = (ella.yaw * Math.PI) / 180,
        ux = Math.sin(g),
        uy = Math.cos(g) * CP,
        bote = Math.abs(Math.sin(paso)) * 2.6 * anda,
        s = ahora - salto,
        sube = s < SALTO_S ? Math.sin((s / SALTO_S) * Math.PI) * 24 : 0,
        aplasta = s > 0.6 && s < 0.85 ? Math.sin(((s - 0.6) / 0.25) * Math.PI) * 0.16 : 0,
        saluda = ahora - saludo < SALUDO_S ? 15 + Math.sin(ahora * 13) * 4 : 0;
      const mano = (lado: number): void => {
        const x = lado * uy * 29 + ux * 4,
          y = -17 - bote - lado * ux * 12 + uy * 3,
          a = Math.sin(paso + (lado > 0 ? 0 : Math.PI)) * 4 * anda,
          mx = x + ux * a + lado * 3,
          my = y + uy * a - (lado > 0 ? saluda : 0);
        vara(ctx, [[x * 0.72, y - 8], [mx, my]], 3, '#f7d9ea'); // prettier-ignore
        ctx.beginPath();
        ctx.arc(mx, my, 4.2, 0, TAU);
        figura(ctx, '#e90464', 2);
      };
      const pie = (lado: number): void => {
        const a = paso + (lado > 0 ? Math.PI : 0),
          f = Math.sin(a) * 7 * anda,
          x = lado * uy * 6 + ux * f,
          y = -lado * ux * 5 + uy * f - Math.max(0, Math.cos(a)) * 4 * anda;
        vara(ctx, [[lado * uy * 5, -15 - bote], [x, y - 3]], 3.6, '#f7d9ea'); // prettier-ignore
        ovalo(ctx, x + ux * 2, y - 1, 5.2, 3.6);
        figura(ctx, '#d4026a', 2);
      };
      const manos = (): void => [1, -1].forEach(mano);
      ctx.scale(0.94 * (1 + aplasta), 0.94 * (1 - aplasta));
      ctx.translate(0, -sube);
      // With her back to us, her hands are behind her.
      if (uy < 0) manos();
      [-1, 1].forEach(pie);
      const retrato = retratos.de(ella.yaw);
      if (retrato) ctx.drawImage(retrato, -32, -72 - bote, 64, 64);
      if (uy >= 0) manos();
    },
    destruir: retratos.destruir,
  };
}
