import { INICIO, NADA } from './inicio';
import { crearMundo } from './mundo';
import { crearOleada } from './oleada';
import { celdas } from './tablero';

const centro = celdas.find((c) => c.lados.every((j) => j >= 0))!;

function correr(quieto = false, inicio = INICIO) {
  const mundo = crearMundo(inicio),
    oleada = crearOleada(mundo, () => quieto);
  let t = 0;
  return {
    mundo,
    oleada,
    escribir(i: number, pisos: number): void {
      oleada.tocar(i);
      mundo.manos[i].set({ ...NADA, que: pisos ? 'casa' : '', pisos });
    },
    /** Which pieces changed during that time. */
    pasan(segundos: number): number[] {
      const out: number[] = [];
      for (const hasta = t + segundos; t < hasta; t += 1 / 60)
        out.push(...oleada.avanzar(t).map((l) => l.v.c.id));
      return out;
    },
    alDia: () => oleada.vistas.every((v, i) => v.d === mundo.dibujos()[i]),
  };
}
const vacio = celdas.map(() => NADA);

describe('the wave', () => {
  it('begins in the piece that was touched, and gets to all the ones that change', () => {
    const p = correr(false, vacio);
    p.escribir(centro.id, 3);
    const [primera, ...resto] = p.pasan(3);
    expect(primera).toBe(centro.id);
    expect(resto.length).toBeGreaterThan(0);
    expect(p.alDia()).toBe(true);
    expect(p.oleada.corre()).toBe(false);
  });

  it('answers at once in every piece that a fast hand touched', () => {
    const p = correr(false, vacio),
      tocadas = [3, 40, 90, 130];
    for (const i of tocadas) p.escribir(i, 1);
    expect(p.pasan(1 / 60).sort((a, b) => a - b)).toEqual(tocadas);
  });

  it('leaves nothing half made when it is undone in the middle', () => {
    const p = correr(false, vacio),
      { id } = centro;
    p.escribir(id, 2);
    p.pasan(0.15);
    expect(p.oleada.vistas[id].nace).not.toBeNull();
    p.oleada.tocar(id);
    p.mundo.volver(vacio);
    p.pasan(1 / 60);
    expect(p.oleada.vistas[id].nace).toBeNull();
    // What was on its way because of the house does not come later.
    p.pasan(3);
    expect(p.alDia()).toBe(true);
  });

  it('has the outline of the ground that is seen, not of the one that is coming', () => {
    const p = correr(false, vacio),
      lazos = () => p.oleada.terreno.lazos[2].length;
    expect(lazos()).toBe(0);
    p.oleada.tocar(centro.id);
    p.mundo.manos[centro.id].set({ ...NADA, nivel: 2 });
    expect(lazos()).toBe(0);
    p.pasan(1 / 60);
    expect(lazos()).toBe(1);
  });

  it('is not there for who asked for less movement: everything is already placed', () => {
    const p = correr(true);
    p.escribir(20, 4);
    p.pasan(1 / 60);
    expect(p.alDia()).toBe(true);
    expect(p.oleada.corre()).toBe(false);
  });
});
