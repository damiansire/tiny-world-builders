import { D, mitadDe } from './casa';
import { crearMundo } from './mundo';
import { crearVecino, haciendo } from './vecinos/vecino';

/** Until it gets to what it wants to do. Returns when. */
function vivir(vecino: ReturnType<typeof crearVecino>): number {
  let t = 0;
  do vecino.mover((t += 0.05), 0.05);
  while (!haciendo(vecino.v) && t < 60);
  return t;
}

describe('who lives in a house', () => {
  it('goes to do something, and does it where it has to', () => {
    const vecino = crearVecino(crearMundo().hogar('gema')),
      { v } = vecino;
    vivir(vecino);
    expect(haciendo(v)).toBe('cocina');
    expect([v.x, v.z, v.piso]).toEqual([v.tarea!.x, v.tarea!.z, v.tarea!.piso]);
  });

  it('goes to what was just put, up the stairs if it has to', () => {
    const vecino = crearVecino(crearMundo().hogar('gema')),
      { v } = vecino;
    const cama = crearMundo()
      .hogar('gema')
      .suyos()
      .find((m) => m.tipo === 'cama')!;
    vecino.querer(cama.id);
    vivir(vecino);
    expect(haciendo(v)).toBe('duerme');
    expect(v.piso).toBe(1);
  });

  it('runs to what is new', () => {
    const cuanto = (quiere: boolean): number => {
      const mundo = crearMundo(),
        cama = mundo.muebles().find((m) => m.casa === 'gema' && m.tipo === 'cama')!,
        vecino = crearVecino(mundo.hogar('gema'));
      // There is nothing else to do: it goes there anyway.
      mundo.muebles.set([cama]);
      if (quiere) vecino.querer(cama.id);
      return vivir(vecino);
    };
    expect(cuanto(true)).toBeLessThan(cuanto(false) * 0.6);
  });

  it('leaves what it was doing when its piece goes away, and does not stay on a floor that is gone', () => {
    const mundo = crearMundo(),
      hogar = mundo.hogar('gema'),
      vecino = crearVecino(hogar),
      { v } = vecino;
    vecino.querer(hogar.suyos().find((m) => m.tipo === 'cama')!.id);
    const t = vivir(vecino);
    mundo.muebles.set([]);
    mundo.luces.set([]);
    mundo.ventanas.set([]);
    mundo.casas.update((l) => l.map((c) => ({ ...c, pisos: 1 })));
    vecino.mover(t + 0.05, 0.05);
    expect([v.piso, v.tarea, haciendo(v)]).toEqual([0, null, null]);
  });

  it('does not go on to a piece that went away while it was on the stairs', () => {
    const mundo = crearMundo(),
      hogar = mundo.hogar('gema'),
      vecino = crearVecino(hogar),
      { v } = vecino,
      cama = hogar.suyos().find((m) => m.tipo === 'cama')!;
    let t = 0;
    const seguir = (hasta: () => boolean): void => {
      while (!hasta() && t < 60) vecino.mover((t += 0.05), 0.05);
    };
    vecino.querer(cama.id);
    seguir(() => (v.altura ?? 0) > 0.4);
    mundo.muebles.set([]);
    mundo.luces.set([]);
    mundo.ventanas.set([]);
    seguir(() => v.altura === null);
    expect([v.piso, v.ruta]).toEqual([1, []]);
  });

  it('is never out of the walls when its house gets narrower', () => {
    const mundo = crearMundo(),
      hogar = mundo.hogar('gema'),
      vecino = crearVecino(hogar),
      { v } = vecino,
      columnas = (cols: number) => mundo.casas.update((l) => l.map((c) => ({ ...c, cols })));
    columnas(7);
    vecino.querer(hogar.suyos().find((m) => m.tipo === 'cama')!.id);
    vecino.mover(0.05, 0.05);
    Object.assign(v, { x: mitadDe(hogar.casa()) - 20 });
    columnas(6);
    for (let k = 2; k < 40; k++) {
      vecino.mover(k * 0.05, 0.05);
      const lejos = Math.max(...[v, ...v.ruta].map(({ x }) => Math.abs(x)));
      expect(lejos).toBeLessThan(mitadDe(hogar.casa()));
    }
    expect(v.tarea?.que).toBe('duerme');
  });

  it('goes to where the stairs are now, when they move while it is on its way', () => {
    for (const [de, a] of [
      ['cocina', 'cama'],
      ['cama', 'cocina'],
    ]) {
      const mundo = crearMundo(),
        hogar = mundo.hogar('gema'),
        cual = (tipo: string) => hogar.suyos().find((m) => m.tipo === tipo)!,
        muebles = [cual(de), cual(a)];
      mundo.luces.set([]);
      mundo.ventanas.set([]);
      mundo.muebles.set(muebles);
      const vecino = crearVecino(hogar),
        { v } = vecino,
        [antes] = hogar.escaleras();
      vecino.querer(muebles[0].id);
      let t = vivir(vecino);
      vecino.querer(muebles[1].id);
      vecino.mover((t += 0.05), 0.05);
      const estante = { id: 900, casa: 'gema', piso: 0, tipo: 'estante', x: (antes.x0 + antes.x1) / 2, y: 0, z: D - 26 } as const; // prettier-ignore
      mundo.muebles.set([...muebles, estante]);
      expect(hogar.escaleras()[0].x0).not.toBe(antes.x0);
      while (!haciendo(v) && t < 60) {
        const { x, z, piso, altura } = v;
        vecino.mover((t += 0.05), 0.05);
        expect(Math.hypot(v.x - x, v.z - z), `to the ${a}`).toBeLessThan(12);
        if (v.piso !== piso) expect(altura ?? v.altura, `to the ${a}`).not.toBeNull();
      }
      expect(v.tarea?.de).toBe(muebles[1].id);
    }
  });

  it('does nothing with a piece while it is in the hand', () => {
    const hogar = crearMundo().hogar('gema'),
      vecino = crearVecino(hogar),
      { v } = vecino,
      cama = hogar.suyos().find((m) => m.tipo === 'cama')!;
    vecino.querer(cama.id);
    const t = vivir(vecino);
    expect(haciendo(v)).toBe('duerme');
    vecino.mover(t + 0.05, 0.05, cama.id);
    expect(haciendo(v)).not.toBe('duerme');
    for (let k = 0; k < 9; k++) vecino.llegar(cama.id);
    expect(v.tarea?.de).not.toBe(cama.id);
  });

  it('is already there when nothing has to move', () => {
    const vecino = crearVecino(crearMundo().hogar('taller'));
    vecino.llegar();
    expect(haciendo(vecino.v)).not.toBeNull();
  });
});
