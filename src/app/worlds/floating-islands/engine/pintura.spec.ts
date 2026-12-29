import { crearCosas } from './cosas';
import { crearMundo, type Mundo } from './mundo';
import { loQueCambia } from './parche';
import { escaleraALaVista } from './detras';
import { conHoyos, curva, pantalla, pintarIsla, type Capa, type Nivel } from './pintar';
import { crearPintura } from './pintura';
import { ALTO, K, dentro } from './suelo';
import type { Camino, Golpe, Lienzo, Loma, Punto } from './tipos';

/** From here, a line of points to the other place. */
const recta = ([ax, ay]: Punto, [bx, by]: Punto, n: number): Punto[] =>
  Array.from({ length: n + 1 }, (_, k) => [ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
function nueva(mundo: Mundo) {
  const pintura = crearPintura(
    mundo,
    crearCosas(mundo),
    () => 0,
    () => false,
    () => undefined,
  );
  pintura.escala(0.5);
  return pintura;
}
type Pintura = ReturnType<typeof nueva>;
/** What the hand did is known a moment later. */
async function alDia(p: Pintura): Promise<void> {
  await new Promise((ok) => setTimeout(ok));
  // In one go, however slow the machine is: with less time it rests before it goes on.
  if (p.avanzar(Infinity, 0, 0)) throw new Error('something is left to paint');
}
/** The side of the little squares that are compared: on the edge of a shape one pixel alone can be different. */
const LADO = 4;
/** How many little squares are of another color. */
function distintos(a: Pintura, b: Pintura): number {
  let n = 0;
  a.pintadas().forEach(({ hoja: p }, i) => {
    const { hoja: q } = b.pintadas()[i];
    if (!p || !q || p.cw !== q.cw || p.ch !== q.ch) throw new Error('another size');
    const w = Math.floor(p.cw / LADO),
      h = Math.floor(p.ch / LADO),
      [u, v] = [p, q].map(({ c, cw, ch }) => {
        const g = new OffscreenCanvas(w, h).getContext('2d')!;
        g.imageSmoothingQuality = 'high';
        g.fillRect(0, 0, w, h);
        g.drawImage(c, 0, 0, cw, ch, 0, 0, w, h);
        return g.getImageData(0, 0, w, h).data;
      });
    for (let k = 0; k < u.length; k++) if (Math.abs(u[k] - v[k]) > 14) n++;
  });
  return n;
}

describe('the pictures of the islands', () => {
  let mundo: Mundo, pintura: Pintura;
  const creadas: Pintura[] = [];
  beforeEach(async () => {
    mundo = crearMundo();
    pintura = nueva(mundo);
    creadas.push(pintura);
    await alDia(pintura);
  });
  afterEach(() => creadas.splice(0).forEach((p) => p.destruir()));
  /** With what the hand did in many steps, each one painted, and all of it at once. */
  async function comprobar(): Promise<void> {
    const deCero = nueva(mundo);
    creadas.push(deCero);
    await alDia(deCero);
    expect(distintos(pintura, deCero)).toBe(0);
  }
  /** Where the middle of the biggest island is. */
  const medio = (): Punto =>
    [...mundo.islas()].sort((a, b) => b.area - a.area)[0].centro.map(Math.round) as Punto;

  it('are the same when a path was painted while it was drawn', async () => {
    const [x, y] = medio(),
      puntos = recta([x - 200, y + 40], [x + 260, y - 60], 24),
      antes = mundo.camino();
    for (let k = 3; k <= puntos.length; k += 3) {
      const suyo: Camino = { puntos: puntos.slice(0, k) };
      mundo.camino.set([...antes, suyo]);
      await alDia(pintura);
    }
    await comprobar();
    mundo.camino.set(antes);
    await alDia(pintura);
    await comprobar();
  });
  it('are the same when a river reached the edge little by little', async () => {
    const [x, y] = medio(),
      antes = mundo.agua();
    for (let k = 1; k <= 16; k++) {
      const puntos = recta([x, y], [x + 420, y + 260], 16)
        .slice(0, k)
        .map(([a, b]) => [a, b, 32] as [number, number, number]);
      mundo.agua.set([...antes, { puntos }]);
      await alDia(pintura);
    }
    await comprobar();
  });
  it('have the same flowers in a patch, where no vine is painted before them', async () => {
    // The end of a line is of whoever paints last: a patch does not paint them all.
    const g = document.createElement('canvas').getContext('2d')!,
      puntas: string[] = [];
    vi.spyOn(g, 'stroke').mockImplementation(() => void puntas.push(g.lineCap));
    const { isla, capa } = [...pintura.pintadas()].sort((a, b) => b.isla.area - a.isla.area)[0],
      [x, y] = [isla.centro[0], isla.centro[1] * K];
    pintarIsla(g, isla, capa, 1, undefined, { x0: x - 200, y0: y - 120, x1: x + 200, y1: y + 120 });
    expect(puntas.length).toBeGreaterThan(0);
    expect(new Set(puntas)).toEqual(new Set(['round']));
  });
  it('are the same when houses and plants came and went', async () => {
    const [x, y] = medio(),
      antes = mundo.foto();
    mundo.casas.update((l) => [
      ...l,
      { c: 901, x: x + 90, y: y + 80, ancho: 90, pisos: 2, estilo: 'taller' },
    ]);
    await alDia(pintura);
    mundo.semillas.update((l) => [...l, { x: x - 120, y: y + 120, k: 77 }]);
    await alDia(pintura);
    await comprobar();
    mundo.volver(antes);
    await alDia(pintura);
    await comprobar();
  });
  it('are painted again when only the deep water is another one', async () => {
    const [x, y] = medio(),
      toque = (r: number, a: number, b: number) => ({
        puntos: [[x + a, y + b, r] as [number, number, number]],
      }),
      // In the middle of the three there is water that is not deep.
      lago = [toque(60, 0, 0), toque(60, 95, 0), toque(60, 47, 82)],
      veces = () => pintura.pintadas().map(({ hoja }) => hoja!.vez);
    mundo.agua.set(lago);
    await alDia(pintura);
    const antes = mundo.orillas(),
      pintadas = veces();
    mundo.agua.set([...lago, toque(32, 47, 27)]);
    await alDia(pintura);
    const { agua, honda } = mundo.orillas();
    expect(agua).toEqual(antes.agua);
    expect(honda).not.toEqual(antes.honda);
    expect(veces()).not.toEqual(pintadas);
    await comprobar();
  });
  it('do not paint again what is far from the hand', async () => {
    const [x, y] = medio(),
      grande = (): number => {
        const [i] = mundo
          .islas()
          .map((s, k) => [s.area, k])
          .sort((a, b) => b[0] - a[0])[0]
          .slice(1);
        return i;
      },
      { hoja } = pintura.pintadas()[grande()],
      g = hoja!.c.getContext('2d')!;
    // A mark in a corner that only somebody who paints all of it would take away.
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#ff0000';
    g.fillRect(2, 2, 3, 3);
    mundo.camino.update((l) => [...l, { puntos: recta([x, y], [x + 90, y], 6) }]);
    await alDia(pintura);
    // It is asked to the picture that there is now: another one would not have the mark.
    const ahora = pintura.pintadas()[grande()].hoja!.c.getContext('2d')!;
    expect([...ahora.getImageData(3, 3, 1, 1).data]).toEqual([255, 0, 0, 255]);
  });

  describe('with a terrace', () => {
    const golpe = (r: number, nivel: Golpe['nivel'], signo: Golpe['signo'] = 1): Golpe => ({
        puntos: [[0, 0, r]],
        nivel,
        signo,
      }),
      llena = [golpe(520, 0), golpe(420, 1)],
      conPozo = [...llena, golpe(250, 1, -1)],
      conOtra = [...conPozo, golpe(120, 1)];
    const deTierra = (tierra: readonly Golpe[]) =>
      crearMundo({ tierra, agua: [], camino: [], casas: [], semillas: [] });
    async function pintada(m: Mundo): Promise<Pintura> {
      const p = nueva(m);
      creadas.push(p);
      await alDia(p);
      return p;
    }
    /** The color of a place of the world, as the first island has it. */
    function color(p: Pintura, x: number, y: number, z: number): [r: number, g: number, b: number] {
      const h = p.pintadas()[0].hoja!,
        e = h.cw / h.w,
        g = new OffscreenCanvas(1, 1).getContext('2d')!;
      // The mean of what is around: no blade of grass decides.
      g.drawImage(h.c, (x - h.x) * e - 5, (y * K - z - h.y) * e - 3, 10, 6, 0, 0, 1, 1);
      const [r, v, b] = g.getImageData(0, 0, 1, 1).data;
      return [r, v, b];
    }
    const esPasto = ([r, v, b]: readonly number[]) => v > r + 8 && v > b + 20;

    it('show the wall at the back of its pit, and the ground at the bottom', async () => {
      const mundo = deTierra(conPozo),
        p = await pintada(mundo),
        [hoyo] = mundo.islas()[0].lomas[0].hoyos,
        atras = Math.min(...hoyo.filter(([x]) => Math.abs(x) < 20).map(([, y]) => y));
      expect(esPasto(color(p, 0, atras - 40, ALTO))).toBe(true);
      expect(esPasto(color(p, 0, atras, ALTO / 3))).toBe(false);
      expect(esPasto(color(p, 0, atras + 90, 0))).toBe(true);
      // There, with the same shadow as if there was no terrace: none.
      const llano = await pintada(deTierra(llena.slice(0, 1)));
      for (const x of [-60, 0, 60])
        color(p, x, atras + 130, 0).forEach((v, k) =>
          expect(Math.abs(v - color(llano, x, atras + 130, 0)[k])).toBeLessThan(12),
        );
      // Biting is seen at once, and undoing too.
      const otro = deTierra(llena),
        q = await pintada(otro);
      expect(distintos(p, q)).toBeGreaterThan(100);
      otro.tierra.set(conPozo);
      await alDia(q);
      expect(distintos(p, q)).toBe(0);
      otro.tierra.set(llena);
      await alDia(q);
      expect(distintos(q, await pintada(deTierra(llena)))).toBe(0);
    });

    it('are painted again for a pit where nothing grew', async () => {
      const mundo = deTierra(llena),
        p = await pintada(mundo),
        antes = mundo.silvestre();
      for (let x = -200; x <= 200; x += 7) {
        mundo.tierra.set([...llena, { puntos: [[x, 0, 38]], nivel: 1, signo: -1 }]);
        const igual = mundo.silvestre().every((q, k) => q.s === antes[k].s && q.z === antes[k].z);
        if (igual && mundo.islas()[0].lomas[0].hoyos.length) break;
      }
      expect(mundo.islas()[0].lomas[0].hoyos.length).toBe(1);
      expect(mundo.silvestre()).toEqual(antes);
      await alDia(p);
      expect(distintos(p, await pintada(deTierra(mundo.tierra())))).toBe(0);
    });

    it('never show a wall over a top, also with a terrace in the pit', async () => {
      const mundo = deTierra(conOtra),
        [grande] = [...mundo.islas()[0].lomas].sort((a, b) => b.area - a.area),
        // Another one in the pit, that goes as far towards us as it fits.
        cerca = [...conPozo, { ...golpe(120, 1), puntos: [[0, 100, 120]] } as Golpe],
        [a, b] = [await pintada(deTierra(conPozo)), await pintada(deTierra(cerca))],
        [p, q] = [a, b].map((o) => o.pintadas()[0].hoja!),
        fuera = [p, q].map(({ c, x, y, cw, ch, w }) => {
          const g = new OffscreenCanvas(cw, ch).getContext('2d')!,
            e = cw / w;
          g.drawImage(c, 0, 0);
          // Without what is seen through the mouth of the pit, and its edge.
          g.setTransform(e, 0, 0, e, -x * e, -y * e);
          g.globalCompositeOperation = 'destination-out';
          g.lineWidth = 46;
          const boca = curva(pantalla(grande.hoyos[0], ALTO));
          g.fill(boca);
          g.stroke(boca);
          return g.getImageData(0, 0, cw, ch).data;
        });
      let otros = 0;
      fuera[0].forEach((v, k) => (otros += +(Math.abs(v - fuera[1][k]) > 14)));
      expect(distintos(a, b)).toBeGreaterThan(100);
      expect(otros).toBe(0);
    });

    const nada: Nivel = {
      agua: [],
      honda: [],
      caminos: [],
      plazas: [],
      sombras: [],
      silvestre: [],
    };
    /** Only the ground and the terraces of some land, with its middle in (550, 380). */
    function soloSuelo(tierra: readonly Golpe[]): Uint8ClampedArray {
      const g = new OffscreenCanvas(1100, 760).getContext('2d')! as unknown as Lienzo,
        [isla] = deTierra(tierra).islas();
      g.setTransform(1, 0, 0, 1, 550, 380);
      pintarIsla(g, isla, { bajo: nada, alto: nada, escaleras: [] }, 1);
      return g.getImageData(0, 0, 1100, 760).data;
    }

    it('have the wall of what stands in a pit behind the wall that is before it', () => {
      const en = (y: number, r: number, signo: Golpe['signo']): Golpe => ({
          puntos: [[0, y, r]],
          nivel: 1,
          signo,
        }),
        sin = [golpe(560, 0), golpe(420, 1), en(150, 250, -1)],
        con = [...sin, en(280, 90, 1)],
        [grande, chica] = [...deTierra(con).islas()[0].lomas].sort((a, b) => b.area - a.area),
        delante = ({ puntos }: Loma) =>
          Math.max(...puntos.filter(([x]) => Math.abs(x) < 40).map(([, y]) => y)) * K,
        borde = delante(grande) - ALTO;
      expect(grande.hoyos.length).toBe(1);
      // The wall of the small one goes down farther than where the other one begins, and its grass.
      expect(delante(chica)).toBeGreaterThan(borde + 30);
      const [a, b] = [sin, con].map((t) => soloSuelo(t));
      let malos = 0;
      for (let y = Math.ceil(borde); y < borde + ALTO; y++)
        for (let x = -40; x < 40; x++) {
          const k = ((y + 380) * 1100 + x + 550) * 4;
          malos += +(Math.abs(a[k] - b[k]) > 14);
        }
      expect(malos).toBe(0);
    });

    it('never show the wall of a terrace that stands in a bite that opens to the side', () => {
      const abierto: Golpe = {
          puntos: [[250, 0, 90], [470, 0, 90]], // prettier-ignore
          nivel: 1,
          signo: -1,
        },
        // As far towards us as it fits.
        dentro: Golpe = { ...golpe(110, 1), puntos: [[0, 110, 110]] },
        sin = [...conPozo, abierto],
        con = [...sin, dentro],
        [grande, chica] = [...deTierra(con).islas()[0].lomas].sort((a, b) => b.area - a.area);
      expect(grande.hoyos).toEqual([]);
      expect(chica).toBeDefined();
      // What is seen of the terrace around, that is nearer to us than the one inside.
      const [a, b] = [sin, con].map((t) => soloSuelo(t));
      let malos = 0;
      for (let y = 0; y < 760; y++)
        for (let x = 0; x < 1100; x++) {
          const suelo = (y - 380 + ALTO) / K;
          if (suelo < 300 || suelo > 380 || Math.abs(x - 550) > 160) continue;
          const k = (y * 1100 + x) * 4;
          malos += +(Math.abs(a[k] - b[k]) > 14);
        }
      expect(malos).toBe(0);
    });

    it('never have stairs over a top that is before them, however the path goes in', () => {
      // In a pit, and in a bite that opens to the side.
      const bahia: Golpe = {
        puntos: [[0, 0, 100], [440, 60, 100]], // prettier-ignore
        nivel: 1,
        signo: -1,
      };
      // And in a pit so near the front that the wall of its terrace is seen under a narrow top.
      const delante: Golpe = { ...golpe(90, 1, -1), puntos: [[0, 290, 90]] };
      // And a long one, where a path that goes in sideways has the edge at the side of its stairs.
      const zanja: Golpe = {
        puntos: [[-220, 0, 74], [220, 0, 74]], // prettier-ignore
        nivel: 1,
        signo: -1,
      };
      let hay = 0;
      for (const mordida of [golpe(110, 1, -1), bahia, delante, zanja])
        for (let k = 0; k < 24; k++) {
          const mundo = deTierra([...llena, mordida]),
            giro = (k / 24) * 2 * Math.PI,
            // More and more to the side: at the end, it only touches the edge.
            lado = (k % 4) * 28,
            [u, v] = [Math.cos(giro), Math.sin(giro)],
            cy = mordida.puntos[0][1],
            de = (s: number): Punto => [s * u * 260 - v * lado, cy + s * v * 260 + u * lado];
          mundo.camino.set([{ puntos: recta(de(-1), de(1), 20) }]);
          const [isla] = mundo.islas(),
            [{ puntos, hoyos }] = isla.lomas;
          // Without the ones that go down outside: nothing is before them.
          const escaleras = mundo
            .escaleras()
            .filter((e) => {
              const pie: Punto = [e.x + e.dx * 78, e.y + e.dy * 78];
              return mordida === bahia || hoyos.some((h) => dentro(h, ...pie));
            })
            .map((e) => [e, escaleraALaVista(isla, e)] as const);
          hay += escaleras.length;
          const [con, sin] = [escaleras, []].map((algunas) => {
            const g = new OffscreenCanvas(700, 420).getContext('2d')! as unknown as Lienzo;
            g.setTransform(1, 0, 0, 1, 300, 230 - cy * K);
            pintarIsla(g, isla, { bajo: nada, alto: nada, escaleras: algunas }, 1);
            const techo = conHoyos(puntos, hoyos, ALTO);
            // Only the tops are looked at, without their edges, and nearer than where the stairs begin.
            if (mordida !== delante) {
              g.globalCompositeOperation = 'destination-in';
              g.fill(techo, 'evenodd');
            }
            g.globalCompositeOperation = 'destination-out';
            // Of the pit that is near the front, all but what is seen through its mouth.
            if (mordida === delante) g.fill(curva(pantalla(hoyos[0], ALTO)));
            g.lineWidth = 4;
            g.stroke(techo);
            for (const [e] of escaleras)
              g.fillRect(e.x - 120, -900, 240, 900 + (e.y + 26 + 16) * K - ALTO);
            return g.getImageData(0, 0, 700, 420).data;
          });
          let otros = 0;
          con.forEach((q, n) => (otros += +(q !== sin[n])));
          expect(otros).toBe(0);
        }
      expect(hay).toBeGreaterThan(50);
    });

    it('are the same when a path went down to a pit little by little', async () => {
      mundo = deTierra(conOtra);
      pintura = await pintada(mundo);
      const puntos = recta([150, -390], [190, 380], 30);
      for (let k = 3; k <= puntos.length; k += 3) {
        mundo.camino.set([{ puntos: puntos.slice(0, k) }]);
        await alDia(pintura);
      }
      expect(mundo.escaleras().length).toBeGreaterThan(0);
      await comprobar();
    });
  });

  it('leave room for all the width of what changed, and no more than that', () => {
    const nada: Nivel = {
        agua: [],
        honda: [],
        caminos: [],
        plazas: [],
        sombras: [],
        silvestre: [],
      },
      con = (bajo: Partial<Nivel>): Capa => ({
        bajo: { ...nada, ...bajo },
        alto: nada,
        escaleras: [],
      }),
      camino = (n: number): Camino => ({ puntos: recta([0, 0], [20 * n, 0], n) });
    expect(loQueCambia(con({ caminos: [camino(9)] }), con({ caminos: [camino(9)] }), true)).toBe(
      null,
    );
    const crece = loQueCambia(
      con({ caminos: [camino(30)] }),
      con({ caminos: [camino(32)] }),
      true,
    )!;
    // A path is 53 wide, with a round end.
    expect(crece.x1).toBeGreaterThan(640 + 27);
    expect(crece.y1).toBeGreaterThan(27);
    expect(crece.x0).toBeGreaterThan(480);
    const lago = (de: number): Punto[] => [
        [0, 0],
        [100, 0],
        [200, 0],
        [200, de],
        [100, 200],
        [0, 200],
      ],
      orilla = loQueCambia(con({ agua: [lago(200)] }), con({ agua: [lago(260)] }), true)!;
    // The sand of a shore is 25 wide, and the water is painted a little lower.
    expect(orilla.x1).toBeGreaterThan(200 + 13);
    expect(orilla.y1).toBeGreaterThan(260 * K + 13 + 8);
    expect(orilla.x0).toBeGreaterThan(50);
  });
});
