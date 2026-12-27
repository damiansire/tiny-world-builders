/* The night behind the planet. It turns too, slower: that is what tells that it is us who move. */
import { azar, limitar } from '../../../drawings/azar';
import { TAU, TINTA, bola } from '../../../drawings/pincel';
import type { Camara } from './camara';
import { MU, mod } from './mapa';
import type { Plano } from './plano';
import { fotografiar } from '../../../drawings/foto';
import type { Terrazas } from './terrazas';
import type { Lienzo } from './tipos';

/** The side of the piece of sky that repeats. */
const LADO = 1100;
export type Cielo = ReturnType<typeof crearCielo>;

function estrellas(c: Lienzo): void {
  for (let k = 0; k < 420; k++) {
    c.globalAlpha = 0.35 + 0.65 * azar(k * 3.3);
    bola(
      c,
      limitar(azar(k * 1.3) * LADO, 4, LADO - 4),
      limitar(azar(k * 2.7 + 4) * LADO, 4, LADO - 4),
      (0.6 + 1.5 * azar(k * 5.1) ** 3) * 1.15,
      k % 9 === 0 ? '#ffd9a0' : k % 7 === 0 ? '#ffc2dd' : '#eef0ff',
    );
  }
}

export function crearCielo({ cam }: Camara, { suelto, dpr }: Plano, { anillo }: Terrazas) {
  let noche: ImageBitmap | null = null,
    nitida = 0;
  const olvidar = (): void => {
    noche?.close();
    noche = null;
  };
  function deNoche(): ImageBitmap {
    const d = dpr();
    if (noche && nitida === d) return noche;
    olvidar();
    nitida = d;
    noche = fotografiar(LADO * d, LADO * d, (c) => {
      c.scale(d, d);
      estrellas(c);
    });
    return noche;
  }

  /**
   * Each one has its place in the turn of the sky, and rises and sets with it. A turn is wider than any screen,
   * so nothing jumps from one side to the other in sight.
   */
  function donde(vuelta: number, lado: number, lejos: number): [number, number] {
    const { W, H, S, u, v } = cam,
      medio = MU / 2;
    return [
      W / 2 + (mod(lado * MU * 0.5 - u * lejos + medio, MU) - medio) * S,
      H * 0.13 + (mod(v * 0.22 - vuelta + 700, 1400) - 700) * S * 0.9,
    ];
  }
  function disco(ctx: Lienzo, r: number, color: string, borde: number, f: () => void): void {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = borde * cam.S;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    f();
    ctx.restore();
  }
  function planeta(ctx: Lienzo): void {
    const { W, S } = cam,
      r = 74 * S;
    const medioAnillo = (desde: number): void => {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.75, r * 0.44, 0, desde, desde + Math.PI);
      ctx.lineCap = 'round';
      for (const [ancho, color] of [
        [15, TINTA],
        [10, '#f2c27a'],
        [3, '#fff0cc'],
      ] as const) {
        ctx.lineWidth = ancho * S;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    };
    ctx.save();
    ctx.translate(...donde(150, W < 640 ? 0.237 : 0.435, 0.2));
    ctx.rotate(-0.32);
    medioAnillo(Math.PI);
    disco(ctx, r, '#b06aa8', 3.4, () => {
      bola(ctx, -r * 0.16, -r * 0.18, r * 0.98, '#d58bb8');
      ctx.fillStyle = '#efb0c4';
      ctx.fillRect(-r, -r * 0.52, r * 1.7, r * 0.2);
      ctx.fillRect(-r, r * 0.04, r * 1.5, r * 0.13);
      bola(ctx, -r * 0.44, -r * 0.5, r * 0.3, '#f8cbd2');
    });
    medioAnillo(0);
    ctx.restore();
  }
  function luna(ctx: Lienzo): void {
    const r = 30 * cam.S;
    ctx.save();
    ctx.translate(...donde(210, cam.W < 640 ? 0.079 : -0.021, 0.18));
    disco(ctx, r, '#a9b8e8', 3, () => {
      bola(ctx, -r * 0.2, -r * 0.2, r * 0.95, '#d5dcf8');
      for (const [x, y, q] of [
        [-0.3, -0.1, 0.22],
        [0.3, 0.3, 0.16],
        [0.2, -0.45, 0.13],
      ])
        bola(ctx, x * r, y * r, q * r, '#b4c0ec');
    });
    ctx.restore();
  }

  return {
    pintar(ctx: Lienzo): void {
      const { W, H, S, u, v } = cam;
      suelto(ctx);
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.8);
      g.addColorStop(0, '#15143f');
      g.addColorStop(0.35, '#302768');
      g.addColorStop(0.75, '#5f4390');
      g.addColorStop(1, '#8a5a98');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const dx = mod(-u * 0.16, LADO),
        dy = mod(v * 0.22, LADO);
      for (let x = dx - LADO; x < W; x += LADO)
        for (let y = dy - LADO; y < H * 0.8; y += LADO) ctx.drawImage(deNoche(), x, y, LADO, LADO);
      planeta(ctx);
      luna(ctx);
      // The air of the planet: it only shows against the night.
      const q = anillo(),
        aire = ctx.createRadialGradient(q.x, q.y, q.r, q.x, q.y, q.r + 210 * S);
      aire.addColorStop(0, 'rgba(255, 226, 184, 0.95)');
      aire.addColorStop(0.1, 'rgba(255, 190, 168, 0.62)');
      aire.addColorStop(0.4, 'rgba(232, 132, 158, 0.26)');
      aire.addColorStop(1, 'rgba(160, 90, 160, 0)');
      ctx.fillStyle = aire;
      ctx.fillRect(0, 0, W, H);
    },
    destruir: olvidar,
  };
}
