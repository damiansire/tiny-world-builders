import { acomodar, noAchica, noCabe, noCrece } from './cabe';
import { COLS_MINIMO, COLS_TOPE, D, PISOS_TOPE, mitadDe } from './casa';
import { INICIO } from './inicio';
import { crearMundo } from './mundo';
import { achicar, construir, derriboEn, obraEn } from './obras';
import { enElSuelo, enLaPared, proyectar } from './proyeccion';
import type { Casa, Cosa, Escrito, Tipo } from './tipos';

const CASA: Casa = { id: 'gema', estilo: 'gema', cols: 6, pisos: 1, vive: 1 };
let serie = 100;
const cosa = <T extends Tipo>(tipo: T, x: number, mas: Partial<Cosa> = {}): Cosa<T> => ({
  id: serie++,
  casa: 'gema',
  piso: 0,
  x,
  y: 0,
  z: 40,
  ...mas,
  tipo,
});
const conCasa = (mas: Partial<Casa> = {}, que: Partial<Escrito> = {}) => {
  const m = crearMundo({ casas: [{ ...CASA, ...mas }], muebles: [], luces: [], ventanas: [], ...que }); // prettier-ignore
  return { m, h: m.hogar('gema') };
};

describe('the houses', () => {
  it('start with everything where it could be put', () => {
    const m = crearMundo();
    const mal = m.hogares.flatMap((h) =>
      h.cosas().flatMap((q) => {
        const no = noCabe(h.casa(), q, h.cosas());
        return no ? [`${q.casa} ${q.piso} ${q.tipo} ${q.x}: ${no}`] : [];
      }),
    );
    expect(mal).toEqual([]);
  });

  it('go back exactly to what they were', () => {
    const m = crearMundo(),
      antes = m.foto();
    m.muebles.update((l) => l.slice(3));
    construir(m, m.hogar('taller').casa(), 'cols');
    m.volver(antes);
    expect(m.foto()).toEqual(INICIO);
    expect(crearMundo().foto()).toEqual(INICIO);
  });

  it('give a name to each new thing, also when there was none', () => {
    const { m } = conCasa();
    expect([m.estrenar(), m.estrenar(), m.proximo]).toEqual([1, 2, 3]);
  });

  it('do not hear about what happens in another one', () => {
    const m = crearMundo(),
      { charcos, cosas } = m.hogar('gema'),
      antes = [charcos(), cosas()];
    m.muebles.update((l) => l.filter((q) => q.casa !== 'hongo'));
    expect([charcos(), cosas()]).toEqual(antes);
    expect(cosas()).toBe(antes[1]);
  });
});

describe('the stairs', () => {
  it('appear with another floor, and find a free stretch of wall', () => {
    const { m, h } = conCasa({ pisos: 2 });
    const [sola] = h.escaleras();
    m.muebles.set([cosa('estante', (sola.x0 + sola.x1) / 2, { z: D - 26 })]);
    const [corrida] = h.escaleras();
    expect(h.escaleras().length).toBe(1);
    expect(corrida.x0).not.toBe(sola.x0);
  });

  it('do not stand on the hole of the ones that come from below, if there is another way', () => {
    const { m, h } = conCasa({ pisos: 3, cols: 4 });
    // Up there, only the right side is free: it is the one that the first stairs like the most.
    m.muebles.set([-190, -100, -10].map((x) => cosa('estante', x, { piso: 2, z: D - 26 })));
    const [una, otra] = h.escaleras();
    expect(otra.x0).toBeGreaterThan(una.x1);
    m.casas.update(([c]) => [{ ...c, cols: 2 }]);
    m.muebles.set([]);
    expect(h.escaleras().length).toBe(2);
  });

  it('do not go through a lamp that stands on the floor', () => {
    const { m, h } = conCasa({ pisos: 2 });
    const [sola] = h.escaleras();
    m.luces.set([cosa('pie', (sola.x0 + sola.x1) / 2, { z: D - 28 })]);
    expect(h.escaleras()[0].x0).not.toBe(sola.x0);
  });

  it('always have a place: nothing can take the last one', () => {
    const { m, h } = conCasa({ pisos: 2, cols: 2 });
    const tapa = cosa('estante', 0, { z: D - 26 });
    expect(noCabe(h.casa(), tapa, [])).toBe('tapaEscalera');
    m.casas.update(([c]) => [{ ...c, pisos: 1 }]);
    m.muebles.set([tapa]);
    expect(noCrece(h.casa(), 'pisos', h.cosas())).toBe('sinEscalera');
  });
});

describe('the furniture', () => {
  it('turns a chair to the closest table', () => {
    const mesa = cosa('mesa', 0, { z: 34 }),
      silla = cosa('silla', -70);
    const { m, h } = conCasa({}, { muebles: [mesa, silla] });
    expect(h.sillas().get(silla.id)).toBe('der');
    m.muebles.set([mesa, { ...silla, x: 70 }]);
    expect(h.sillas().get(silla.id)).toBe('izq');
    m.muebles.set([silla]);
    expect(h.sillas().get(silla.id)).toBe('frente');
  });

  it('takes the pipe of a stove up through every floor', () => {
    const { h } = conCasa({ pisos: 3 }, { muebles: [cosa('cocina', -100)] });
    expect(h.tubos().map((t) => [t.piso, t.desde > 0])).toEqual([[0, true], [1, false], [2, false]]); // prettier-ignore
  });

  it('gives a room its name', () => {
    const { m, h } = conCasa({ pisos: 2 }, { muebles: [cosa('cama', 0)] });
    expect(h.nombres()).toEqual(['dormitorio', 'vacio']);
    m.muebles.update((l) => [...l, cosa('cocina', -150)]);
    expect(h.nombres()[0]).toBe('cocina');
  });

  it('flowers only where the light of a window falls, and only if it is a plant', () => {
    const planta = cosa('planta', 0, { z: 60 }),
      cofre = cosa('cofre', 80, { z: 10 });
    const { m, h } = conCasa({}, { muebles: [planta, cofre] });
    expect(h.flores().size).toBe(0);
    m.ventanas.set([cosa('arco', -40, { y: 90 })]);
    expect([...h.flores()]).toEqual([planta.id]);
    m.muebles.set([{ ...planta, x: -300 }]);
    expect(h.flores().size).toBe(0);
  });

  it('throws its shadow away from the lamp', () => {
    const { m, h } = conCasa({}, { muebles: [cosa('cofre', 0)], luces: [cosa('colgante', -80)] });
    expect(h.sombras()[0].dx).toBeGreaterThan(0);
    m.luces.update(([l]) => [{ ...l, x: 80 }]);
    expect(h.sombras()[0].dx).toBeLessThan(0);
  });

  it('lights the windows of a floor only when something is on in it', () => {
    const { m, h } = conCasa({ pisos: 2 }, { ventanas: [cosa('arco', 0, { y: 90 })] });
    expect(h.encendidos()).toEqual([0, 0]);
    m.luces.set([cosa('colgante', 0, { piso: 1 })]);
    expect(h.encendidos()).toEqual([0, 1]);
  });
});

describe('who lives there', () => {
  it('finds something to do with each piece, and looks through a window when there is none', () => {
    const { m, h } = conCasa({}, { ventanas: [cosa('arco', 0, { y: 90 })] });
    expect(h.tareas().map((q) => q.que)).toEqual(['mira']);
    m.muebles.set([cosa('cama', 0)]);
    expect(h.tareas().map((q) => q.que)).toEqual(['duerme']);
  });

  it('needs a lamp to read', () => {
    const { m, h } = conCasa({}, { muebles: [cosa('estante', 0), cosa('cama', 200)] });
    expect(h.tareas().map((q) => q.que)).not.toContain('lee');
    m.luces.set([cosa('farol', 40, { y: 90 })]);
    expect(h.tareas().map((q) => q.que)).toContain('lee');
  });
});

describe('the hand', () => {
  it('goes back from the picture to the room', () => {
    for (const p of [0, 1, 2]) {
      const [x, y] = proyectar(p, 90, 0, 50),
        suelo = enElSuelo(p, x, y);
      expect([suelo.X, suelo.Z].map(Math.round)).toEqual([90, 50]);
      const [a, b] = proyectar(p, -70, 100, D),
        pared = enLaPared(p, a, b);
      expect([pared.X, pared.Y].map(Math.round)).toEqual([-70, 100]);
    }
  });

  it('puts a piece in the closest place where it fits, and says why not', () => {
    const cofre = cosa('cofre', 0, { z: 40 }),
      nueva = cosa('silla', 0),
      en = (x: number, z: number) => proyectar(0, x, 0, z);
    const { q, no } = acomodar(CASA, nueva, 0, ...en(34, 40), [cofre]);
    expect(no).toBeNull();
    expect(noCabe(CASA, q, [cofre])).toBeNull();
    const [una, otra] = [cosa('cama', 0), cosa('cama', 0)];
    expect(acomodar(CASA, otra, 0, ...en(0, 40), [una]).no).toBe('ocupado');
  });

  it('makes a house bigger until it cannot', () => {
    const { m, h } = conCasa();
    for (let k = CASA.pisos; k < PISOS_TOPE; k++) construir(m, h.casa(), 'pisos');
    for (let k = CASA.cols; k < COLS_TOPE; k++) construir(m, h.casa(), 'cols');
    expect(noCrece(h.casa(), 'pisos', [])).toBe('alta');
    expect(noCrece(h.casa(), 'cols', [])).toBe('ancha');
    expect(h.escaleras().length).toBe(PISOS_TOPE - 1);
  });

  it('does not grow to a side if its stairs would have no place left', () => {
    const { h } = conCasa({ cols: 5, pisos: 2 }, { muebles: [
      cosa('banco', -89, { z: 88 }), cosa('banco', 187, { z: 46 }), cosa('escritorio', -195, { z: 90 }),
      cosa('cofre', -273, { piso: 1, z: 96 }),
    ] }); // prettier-ignore
    for (const q of h.cosas()) expect(noCabe(h.casa(), q, h.cosas())).toBeNull();
    expect(noCrece(h.casa(), 'cols', h.cosas())).toBe('sinEscalera');
    expect(noCrece(h.casa(), 'cols', [])).toBeNull();
  });

  it('takes what hangs from the gable up with the roof', () => {
    const { m, h } = conCasa({}, { ventanas: [cosa('redonda', 0, { y: 210 }), cosa('arco', 100, { y: 90 })] }); // prettier-ignore
    construir(m, h.casa(), 'pisos');
    expect(h.vanos().map((v) => v.piso)).toEqual([1, 0]);
    for (const q of h.cosas()) expect(noCabe(h.casa(), q, h.cosas())).toBeNull();
  });

  it('takes away what was added, and leaves the house as it was', () => {
    for (const id of ['gema', 'hongo', 'taller'] as const)
      for (const que of ['pisos', 'cols'] as const) {
        const m = crearMundo(),
          h = m.hogar(id),
          antes = m.foto();
        construir(m, h.casa(), que);
        expect(noAchica(h.casa(), que, h.cosas()), `${id} ${que}`).toBeNull();
        achicar(m, h.casa(), que);
        expect(m.foto()).toEqual(antes);
      }
  });

  it('only makes a house smaller if everything still fits, and says why not', () => {
    const { m, h } = conCasa({ pisos: 2 }, { muebles: [cosa('cofre', 0, { piso: 1 })] });
    expect(noAchica(h.casa(), 'pisos', h.cosas())).toBe('pisoLleno');
    expect(noAchica(h.casa(), 'cols', h.cosas())).toBeNull();
    m.muebles.set([cosa('cofre', -330)]);
    expect(noAchica(h.casa(), 'pisos', h.cosas())).toBeNull();
    expect(noAchica(h.casa(), 'cols', h.cosas())).toBe('ladosLlenos');
  });

  it('makes a house bigger from the outside, and smaller from its last floor and its ends', () => {
    const { m, h } = conCasa({ pisos: 2 }),
      orilla = mitadDe(CASA),
      obra = (x: number, y: number) => obraEn(h, x, y)?.que,
      derribo = (x: number, y: number) => derriboEn(h, x, y)?.que;
    expect([obra(0, -400), obra(orilla + 40, -90), obra(-orilla - 40, -90)]).toEqual(['pisos', 'cols', 'cols']); // prettier-ignore
    for (const x of [-orilla + 10, 0, orilla - 10]) expect(obra(x, -90)).toBeUndefined();
    expect([derribo(0, -240), derribo(orilla - 10, -90), derribo(10 - orilla, -90)]).toEqual(['pisos', 'cols', 'cols']); // prettier-ignore
    expect([derribo(0, -90), derribo(orilla + 90, -90)]).toEqual([undefined, undefined]);
    // The last floor goes first, but when only one of the two can be taken away, it is that one.
    m.muebles.set([cosa('cofre', 0, { piso: 1 })]);
    expect(derriboEn(h, orilla - 10, -240)).toEqual({ que: 'cols', no: null });
    m.casas.update(([c]) => [{ ...c, pisos: 1, cols: COLS_MINIMO }]);
    expect(derribo(0, -90)).toBeUndefined();
    expect(derribo(mitadDe(h.casa()) - 10, -90)).toBeUndefined();
  });
});
