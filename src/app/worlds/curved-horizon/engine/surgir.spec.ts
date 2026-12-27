import { cosa } from './a-la-vista';
import { salenAntes, type Subiendo } from './surgir';

const arbol = (v: number) => {
  const o = cosa({ u: 0, v, nivel: 0, media: 10, alto: 90, pinta: () => undefined });
  o.en.v = v;
  return o;
};
const pieza = (v: number, ...suyas: readonly unknown[]): Subiendo => ({
  v,
  tapa: 0,
  lleva: (o) => suyas.includes(o),
  pinta: () => undefined,
});

describe('salenAntes', () => {
  it('paints up to the piece that carries a thing, when two rise at once', () => {
    // Its feet are nearer than the edge of the piece behind, and farther than the edge of its own.
    const suyo = arbol(500),
      lejos = pieza(450),
      cerca = pieza(300, suyo),
      suben = [lejos, cerca];
    expect(salenAntes(suben, suyo)).toEqual([lejos, cerca]);
    expect(suben).toEqual([]);
  });

  it('leaves for later the ground that rises in front of a thing', () => {
    const suben = [pieza(700), pieza(450)];
    expect(salenAntes(suben, arbol(500)).map((s) => s.v)).toEqual([700]);
    expect(suben.map((s) => s.v)).toEqual([450]);
  });
});
