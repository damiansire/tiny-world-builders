import { INICIO } from '../../floating-islands/engine/inicio';
import { aLaMarca, horaDe, lugarDe } from './arco';
import { leer, numeros } from './color';
import { luzDe, RELEVO } from './luz-del-dia';
import { crearMundo } from './mundo';
import { crearReloj } from './reloj';
import { soloLuz, sinSombra, tenir } from './tenir';
import { SOMBRA } from '../../floating-islands/engine/pintar';

const HORAS = Array.from({ length: (30 - 6) * 20 + 1 }, (_, k) => 6 + k / 20);

describe('the light of an hour', () => {
  it('never jumps, and the night joins with the next morning', () => {
    for (let k = 1; k < HORAS.length; k++) {
      const a = luzDe(HORAS[k - 1]),
        b = luzDe(HORAS[k]);
      for (const n of ['suelo', 'sombra', 'agua', 'rayo'] as const)
        for (const q of [0, 1, 2]) expect(Math.abs(a[n][q] - b[n][q])).toBeLessThan(14);
    }
    expect({ ...luzDe(30), h: 0 }).toEqual({ ...luzDe(6), h: 0 });
  });

  it('changes the sun for the moon while nobody casts a shadow', () => {
    const m = crearMundo();
    let cambios = 0;
    for (let k = 1; k < HORAS.length; k++) {
      m.hora.set(HORAS[k - 1]);
      const [x] = m.astro(),
        [fx, fy] = m.foco();
      m.hora.set(HORAS[k]);
      expect(Math.hypot(m.foco()[0] - fx, m.foco()[1] - fy)).toBeLessThan(140);
      if (Math.abs(m.astro()[0] - x) < 90) continue;
      cambios++;
      expect(m.luz().sombraA).toBeLessThan(0.12);
      expect(m.luz().rayoA).toBeLessThan(0.05);
      // And neither of them is seen in the sky.
      expect(m.asoma()).toBeLessThan(0.02);
    }
    expect(cambios).toBe(2);
    expect(RELEVO.tarde).toBeLessThan(RELEVO.madrugada);
  });
});

describe('the world by the hour', () => {
  it('has shadows that fall away from the light, longer when the sun is low', () => {
    const m = crearMundo();
    m.hora.set(18);
    const [ax] = m.astro();
    expect(m.sombra()(ax - 400)[0]).toBeLessThan(0);
    expect(m.sombra()(ax + 400)[0]).toBeGreaterThan(0);
    const larga = m.sombra()(ax)[1];
    m.hora.set(13);
    expect(m.sombra()(0)[1]).toBeLessThan(larga);
  });

  it('lights its windows when it gets dark, and lets the fireflies out at night', () => {
    const m = crearMundo();
    m.hora.set(12);
    expect([m.encendidas().length, m.luciernagas().length]).toEqual([0, 0]);
    m.hora.set(20);
    expect(m.encendidas().length).toBe(m.casas().length);
    expect(m.luciernagas().length).toBe(0);
    m.hora.set(23);
    expect(m.luciernagas().length).toBeGreaterThan(3);
    expect(m.luciernagas().some((p) => p.tipo === 'nenufar')).toBe(false);
  });

  it('is lit again only so many times in each hour, however little the hand moves', () => {
    const m = crearMundo();
    m.hora.set(10);
    const luz = m.luz();
    m.hora.set(10.01);
    expect(m.luz()).toBe(luz);
    m.hora.set(10.06);
    expect(m.luz()).not.toBe(luz);
  });

  it('says what stops the beams as soon as it is built', () => {
    const m = crearMundo(),
      antes = m.rayos();
    m.casas.update((l) => [...l, { c: 99, x: 0, y: 0, ancho: 100, pisos: 1, estilo: 'gema' }]);
    expect(m.rayos()).not.toBe(antes);
    expect(m.rayos().tapan.casas.some((c) => c.c === 99)).toBe(true);
  });

  it('keeps its hour when something is undone', () => {
    const m = crearMundo(),
      foto = m.foto();
    m.hora.set(22);
    m.casas.set([]);
    m.volver(foto);
    expect(m.casas()).toBe(INICIO.casas);
    expect(m.hora()).toBe(22);
  });
});

describe('the clock', () => {
  it('goes on with the keys after midnight', () => {
    const m = crearMundo(),
      { dial } = crearReloj(m);
    m.hora.set(26);
    expect(dial.value()).toBe(26);
    expect(dial.max).toBe(30);
    dial.set(dial.value() + dial.step);
    expect(dial.text()[1]).toBe('2:30');
  });
  it('gives back the hour of each place of its arc', () => {
    for (let h = 6; h <= 24; h += 0.25) expect(horaDe(lugarDe(h))).toBeCloseTo(h, 6);
    expect([horaDe(-1), horaDe(2)]).toEqual([6, 24]);
  });
  it('goes to a mark that is pointed at from near', () => {
    expect(aLaMarca(18.3)).toBe(18);
    expect(aLaMarca(13)).toBe(13);
  });
});

describe('the colors on their way to a canvas', () => {
  it('are read as the drawings write them', () => {
    expect(numeros('#fa0')).toEqual([255, 170, 0]);
    expect(leer('rgba(24, 58, 92, 0.3)')).toEqual({ color: [24, 58, 92], a: 0.3 });
    expect(leer('red')).toBeNull();
  });
  it('leave out the shadow, or all that gives no light', () => {
    const g = document.createElement('canvas').getContext('2d')!;
    tenir(g, sinSombra);
    g.fillStyle = SOMBRA;
    expect(g.fillStyle).toBe('rgba(0, 0, 0, 0)');
    g.fillStyle = '#ff0000';
    expect(g.fillStyle).toBe('#ff0000');
    const luz = soloLuz({ '#ffe08a': '#ffcf6a' });
    expect(luz('#ffe08a')).toBe('#ffcf6a');
    expect(luz('#ff0000')).toBe('rgba(0,0,0,1)');
    expect(luz(g.createLinearGradient(0, 0, 0, 9))).toBe('#000');
  });
});
