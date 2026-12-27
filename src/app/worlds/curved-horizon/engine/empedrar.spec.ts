import { empedrar } from './empedrar';
import { MU, MV } from './mapa';

const TODO = () => true;
function losas(radio: number, sirve: (u: number, v: number) => boolean = TODO) {
  const r: [u: number, v: number][] = [];
  empedrar(radio, sirve, (_, anillo, a0, a1) => {
    const medio = (a0 + a1) / 2;
    r.push([Math.cos(medio) * (anillo + 13.5), Math.sin(medio) * (anillo + 13.5)]);
  });
  return r;
}

describe('empedrar', () => {
  it('covers a square without holes', () => {
    const puestas = losas(200);
    for (let u = -130; u <= 130; u += 10)
      for (let v = -130; v <= 130; v += 10)
        expect(Math.min(...puestas.map(([a, b]) => Math.hypot(a - u, b - v)))).toBeLessThan(24);
  });
  it('does not put a flagstone over another one, not even when the whole world is a square', () => {
    const puestas = losas(70_000),
      cada = 30,
      donde = new Map<string, [number, number][]>(),
      clave = (u: number, v: number) => `${Math.floor(u / cada)},${Math.floor(v / cada)}`;
    // The nine turns of the world that can be in sight.
    const todas = [-1, 0, 1].flatMap((i) =>
      [-1, 0, 1].flatMap((j) =>
        puestas.map(([u, v]): [number, number] => [u + i * MU, v + j * MV]),
      ),
    );
    for (const p of todas) {
      const k = clave(...p),
        suyas = donde.get(k);
      if (suyas) suyas.push(p);
      else donde.set(k, [p]);
    }
    let encima = 0;
    for (const [u, v] of puestas) {
      let cerca = 0;
      for (const a of [-cada, 0, cada])
        for (const b of [-cada, 0, cada])
          for (const [x, y] of donde.get(clave(u + a, v + b)) ?? [])
            if (Math.hypot(x - u, y - v) < 16) cerca++;
      if (cerca > 1) encima++;
    }
    expect(puestas.length).toBeGreaterThan((0.8 * MU * MV) / (27 * 33));
    expect(encima / puestas.length).toBeLessThan(0.03);
  });
  it('asks before it covers what is far from the middle', () => {
    expect(losas(400, () => false).every(([u, v]) => Math.hypot(u, v) < 110)).toBe(true);
  });
});
