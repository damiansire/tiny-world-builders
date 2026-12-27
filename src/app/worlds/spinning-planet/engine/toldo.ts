/* An awning on four sides, in stripes, with its wavy edge: the roof of the workshop and of the market. */
import type { V3 } from './vector';
import { enTinta, type Volumen } from './volumen';

const TIRAS = ['#4fb39c', '#fdf6ea'],
  TAPA = '#e8d6b4';
export interface MedidasDeToldo {
  /** At the eaves, and at the top. */
  readonly W: number;
  readonly D: number;
  readonly W1: number;
  readonly D1: number;
  /** Where its eaves are, and how high it is over them. */
  readonly y: number;
  readonly T: number;
}
export function toldo(v: Volumen, { W, D, W1, D1, y, T }: MedidasDeToldo): void {
  const { ctx, uz } = v.f,
    tapa = y + T;
  if (uz > 0) {
    v.poligono([
      [-W1 / 2, tapa, -D1 / 2],
      [W1 / 2, tapa, -D1 / 2],
      [W1 / 2, tapa, D1 / 2],
      [-W1 / 2, tapa, D1 / 2],
    ]);
    v.tinta();
    v.rellenar(v.cara(TAPA, 0, 1, 0));
  }
  const lados = (
    [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ] as const
  )
    .map(([nx, nz]) => {
      const [ancho, arriba, lejos, cerca] = nz ? [W, W1, D / 2, D1 / 2] : [D, D1, W / 2, W1 / 2],
        seVe = v.hondo(nx * T, lejos - cerca, nz * T) > 0;
      return { nx, nz, ancho, arriba, lejos, cerca, seVe, orden: v.hondo(nx, 0, nz) };
    })
    .filter((l) => l.seVe)
    .sort((p, q) => p.orden - q.orden);
  for (const { nx, nz, ancho, arriba, lejos, cerca } of lados) {
    const cae = lejos - cerca,
      largo = Math.hypot(T, cae),
      n = Math.max(3, Math.round(ancho / 21)),
      w = ancho / n,
      angosta = arriba / ancho,
      baja: V3 = [(nx * cae) / largo, -T / largo, (nz * cae) / largo];
    // Down the slope is y on the canvas: the top at 0, the eaves at `largo`.
    v.enPared([nx * cerca, tapa, nz * cerca], [nz, 0, -nx], baja);
    for (let i = 0; i < n; i++) {
      const x = -ancho / 2 + w * i;
      ctx.beginPath();
      ctx.moveTo(x * angosta, 0);
      ctx.lineTo((x + w) * angosta, 0);
      ctx.lineTo(x + w, largo);
      ctx.arc(x + w / 2, largo, w / 2, 0, Math.PI);
      ctx.closePath();
      enTinta(ctx, v.cara(TIRAS[i % 2], nx * 0.6, 0.6, nz * 0.6), 2.2);
    }
  }
  v.recto();
}
