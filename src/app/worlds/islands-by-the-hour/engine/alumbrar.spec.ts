import { alumbrar, type Puesta, type SinLuz } from './alumbrar';
import { crearMundo } from './mundo';
import { repartir } from './pliegos';
import { crearTalleres, nuevoLienzo } from './talleres';

/** Something that fills its canvas nearly to the edge: what is beside it in a sheet is near. */
function cosa(w: number, h: number, color: string, fino: number): SinLuz {
  const c = nuevoLienzo(w, h),
    g = c.getContext('2d')!;
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 0, 0, 7);
  g.fill();
  g.fillStyle = '#ffe08a';
  g.fillRect(w * 0.4, h * 0.4, w * 0.2, h * 0.2);
  // Seen from very near: the edges are much thicker than the air around it.
  return { c, x: 0, y: 0, w: w / 2.4, h: h / 2.4, fino, claro: 0 };
}
function luces({ c: { width, height } }: SinLuz): HTMLCanvasElement {
  const c = nuevoLienzo(width, height),
    g = c.getContext('2d')!;
  g.fillStyle = '#ffb347';
  g.fillRect(width * 0.4, height * 0.4, width * 0.2, height * 0.2);
  return c;
}
/** As it is seen over something: the color of a pixel that is hardly there says nothing. */
function pixeles(c: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
  const g = nuevoLienzo(w, h).getContext('2d')!;
  g.fillStyle = '#708090';
  g.fillRect(0, 0, w, h);
  g.drawImage(c, x, y, w, h, 0, 0, w, h);
  return g.getImageData(0, 0, w, h).data;
}

describe('the light over the pictures', () => {
  it('is the same for many at once as for one alone', () => {
    const mundo = crearMundo(),
      talleres = crearTalleres(),
      cosas = [
        cosa(120, 160, '#4f9a6a', 1),
        cosa(60, 60, '#d96a5a', 0.5),
        cosa(90, 200, '#7a6ad0', 1),
        cosa(30, 44, '#e8c25a', 0.36),
        cosa(140, 70, '#f4f0e8', 1),
      ],
      todas: Omit<Puesta, 'x' | 'y'>[] = cosas.flatMap((s, k) =>
        [-1, 0, 1].map((zona) => ({ s, zona, brilla: k % 2 ? null : luces(s) })),
      ),
      distintas: string[] = [];
    let mirados = 0;
    for (const hora of [7, 18, 20.5, 23]) {
      mundo.hora.set(hora);
      const [{ sitios, w, h }, ...mas] = repartir(todas, ({ s }) => s.c),
        juntas = nuevoLienzo(w, h);
      expect(mas).toEqual([]);
      alumbrar(
        mundo,
        talleres,
        sitios.map(({ que, x, y }) => ({ ...que, x, y })),
        juntas,
        w,
        h,
      );
      for (const { que, x, y } of sitios) {
        const { width, height } = que.s.c,
          sola = nuevoLienzo(width, height);
        alumbrar(mundo, talleres, [{ ...que, x: 0, y: 0 }], sola, width, height);
        const a = pixeles(juntas, x, y, width, height),
          b = pixeles(sola, 0, 0, width, height),
          lejos = a.reduce((m, v, k) => Math.max(m, Math.abs(v - b[k])), 0);
        mirados += a.filter((v, k) => k % 4 === 0 && Math.abs(v - 0x70) > 8).length;
        if (lejos > 3) distintas.push(`${hora}: ${width}x${height} at ${que.zona}, ${lejos}`);
      }
    }
    expect(mirados).toBeGreaterThan(100_000);
    expect(distintas).toEqual([]);
    talleres.vaciar();
  });
});
