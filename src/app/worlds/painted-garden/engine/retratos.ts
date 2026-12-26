/* Angie from every side, as pictures: her facets cost nothing in each frame. */
import { proyectar } from '../../../drawings/angie-3d';
import { TAU, TINTA } from '../../../drawings/pincel';
import { crearHoja, soltarHoja, type Hoja } from './lienzo';

/** How many sides there are, how far down the camera looks and the pixels of each picture. */
const LADOS = 24,
  PICADA = 27,
  PIXELES = 190,
  BORDE = 6;

export type Retratos = ReturnType<typeof crearRetratos>;
export function crearRetratos() {
  const hechos: (Hoja | null)[] = Array(LADOS).fill(null);
  let pedidos = 0,
    vive = true;

  function guardar(k: number, img: HTMLImageElement): void {
    const dentro = PIXELES - 2 * BORDE,
      silueta = crearHoja(PIXELES, PIXELES),
      hoja = crearHoja(PIXELES, PIXELES);
    silueta.ctx.drawImage(img, BORDE, BORDE, dentro, dentro);
    silueta.ctx.globalCompositeOperation = 'source-in';
    silueta.ctx.fillStyle = TINTA;
    silueta.ctx.fillRect(0, 0, PIXELES, PIXELES);
    // The same ink around her as around everything else.
    for (let q = 0; q < 16; q++) {
      const a = (q / 16) * TAU;
      hoja.ctx.drawImage(silueta.tela, Math.cos(a) * 4.6, Math.sin(a) * 4.6);
    }
    hoja.ctx.drawImage(img, BORDE, BORDE, dentro, dentro);
    soltarHoja(silueta);
    hechos[k] = hoja;
  }
  return {
    /** One in each frame: all at once, the first frame would wait for them. */
    pedirUno(): void {
      if (pedidos >= LADOS) return;
      const k = pedidos++,
        img = new Image(),
        dibujo = proyectar({ yaw: (k * 360) / LADOS, pitch: PICADA }, `a${k}`),
        svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-85 -95 170 170" width="${PIXELES}" height="${PIXELES}">${dibujo}</svg>`;
      img.onload = () => {
        if (vive) guardar(k, img);
      };
      img.src = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    },
    /** The one that looks there, in degrees. While it is not ready, the nearest one that is. */
    de(yaw: number): HTMLCanvasElement | null {
      const k = Math.round(yaw / (360 / LADOS));
      for (let lejos = 0; lejos <= LADOS / 2; lejos++)
        for (const lado of [k + lejos, k - lejos]) {
          const h = hechos[((lado % LADOS) + LADOS) % LADOS];
          if (h) return h.tela;
        }
      return null;
    },
    destruir(): void {
      vive = false;
      for (const h of hechos) if (h) soltarHoja(h);
    },
  };
}
