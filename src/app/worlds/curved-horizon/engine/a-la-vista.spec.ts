import { azar } from '../../../drawings/azar';
import { NADIE, cosa, crearAlaVista } from './a-la-vista';
import { crearCamara } from './camara';
import { crearContornos } from './contornos';
import { ALZA, C, MU, MV, N, NU, NV, celda, mod } from './mapa';
import { separar } from './relieve';

const NADA = new Uint8Array(N);
const poste = (i: number, j: number, nivel: number, alto = 120) =>
  cosa({
    u: (i + 0.5) * C,
    v: (j + 0.5) * C,
    nivel,
    media: 30,
    alto,
    pinta: () => undefined,
  });
function mirando(tierra: Int8Array, cosas: readonly ReturnType<typeof poste>[], v = 20 * C) {
  const camara = crearCamara(),
    { cam, encuadrar } = camara,
    aLaVista = crearAlaVista(camara);
  encuadrar(32 * C, v, 1, 1663, 751);
  const g = separar(
    { tierra, agua: NADA, camino: NADA, enPlaza: NADA },
    { i: 0, j: Math.floor(cam.desde / C) },
    crearContornos(),
  );
  aLaVista.mirar(g, cosas);
  return { aLaVista, g, camara };
}

describe('aLaVista', () => {
  it('paints nothing before the terrace it stands on', () => {
    for (let k = 0; k < 20; k++) {
      const tierra = new Int8Array(N);
      for (let q = 0; q < 26; q++) {
        const i = 20 + Math.floor(azar(k * 31 + q) * 22),
          j = 10 + Math.floor(azar(k * 17 + q * 3) * 20),
          nivel = 1 + Math.floor(azar(k + q * 7) * 3);
        for (let b = 0; b < 3; b++) for (let a = 0; a < 4; a++) tierra[celda(i + a, j + b)] = nivel;
      }
      const cosas = [];
      for (let j = 8; j < 34; j++)
        for (let i = 18; i < 48; i++) cosas.push(poste(i, j, tierra[celda(i, j)]));
      const { aLaVista } = mirando(tierra, cosas);
      expect(aLaVista.lista.length).toBeGreaterThan(300);
      for (const { en } of aLaVista.lista)
        expect(en.tapa === NADIE || en.tapa > en.lugar).toBe(true);
    }
  });

  it('paints a low terrace before the hill in front of it, also when one of its arms comes nearer', () => {
    const tierra = new Int8Array(N);
    for (let j = 16; j < 24; j++) tierra[celda(28, j)] = 1;
    for (let i = 28; i < 37; i++) tierra[celda(i, 22)] = 1;
    for (let i = 30; i < 35; i++) tierra[celda(i, 19)] = 3;
    const { g } = mirando(tierra, []),
      lugar = (i: number, j: number) => g.lugarDe[1][(j - g.j0) * NU + i - g.i0];
    expect(lugar(32, 22)).toBeLessThan(lugar(32, 19));
  });

  it('paints a pier after its own ground, although the land behind it is lower', () => {
    const tierra = new Int8Array(N),
      sube = (i0: number, i1: number, j0: number, j1: number, nivel: number) => {
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) tierra[celda(i, j)] = nivel;
      };
    sube(26, 34, 14, 18, 1);
    sube(20, 25, 10, 18, 1);
    sube(28, 32, 12, 12, 3);
    const muelle = cosa({
      u: 30.5 * C,
      v: 19 * C,
      nivel: 1,
      media: C / 2 + 20,
      alto: 60,
      hondo: 4,
      pinta: () => undefined,
    });
    const { g } = mirando(tierra, [muelle]),
      suelo = g.lugarDe[1][(15 - g.j0) * NU + 30 - g.i0];
    expect(suelo).toBeGreaterThan(-1);
    expect(muelle.en.tapa).toBeGreaterThan(suelo);
  });

  it('paints each row of a long pier that is in sight once, wherever its far end is', () => {
    const camara = crearCamara(),
      { cam, P, en, encuadrar, bordeEn, sitios } = camara,
      aLaVista = crearAlaVista(camara),
      tierra = new Int8Array(N),
      ctx = {} as CanvasRenderingContext2D;
    let vistas = 0;
    for (const [W, H] of [
      [1663, 751],
      [390, 720],
    ])
      for (const zoom of [0.72, 1])
        for (const largo of [6, 14, 22, 34])
          for (let v = 0; v < MV; v += 170) {
            encuadrar(32 * C, v, zoom, W, H);
            const g = separar(
                { tierra, agua: NADA, camino: NADA, enPlaza: NADA },
                { i: 0, j: 3 * Math.floor(cam.desde / C / 3) },
                crearContornos(),
              ),
              pintadas: number[] = [];
            const muelle = cosa({
              u: 32 * C,
              v: largo * C,
              nivel: 0,
              media: C,
              alto: 60,
              hondo: largo,
              pinta() {
                for (let j = 0; j < largo; j++)
                  for (const [, b] of sitios([[32 * C, (j + 0.5) * C, 0]])) pintadas.push(b);
              },
            });
            aLaVista.mirar(g, [muelle]);
            for (const o of aLaVista.lista)
              if (o.en.d <= 0 || o.en.asoma) aLaVista.pintar(ctx, o, 0, o.en.asoma);
            for (let j = 0; j < largo; j++)
              for (const mas of [-MV, 0, MV, 2 * MV]) {
                const fila = (j + 0.5) * C + mas;
                en(32 * C, fila, 0);
                if (P.y > H || fila < cam.v + cam.bAbajo || fila > bordeEn(32 * C) - C) continue;
                vistas++;
                expect(pintadas.filter((b) => Math.abs(b - fila) < 20).length).toBe(1);
              }
          }
    expect(vistas).toBeGreaterThan(1000);
  });

  it('hides the foot of what is behind a hill, however far behind it is', () => {
    let tapados = 0,
      libres = 0;
    for (const nivel of [1, 2, 3, 4])
      for (let j = 14; j < 32; j++) {
        const tierra = new Int8Array(N);
        for (let i = 26; i < 38; i++) tierra[celda(i, j)] = nivel;
        for (let atras = 0; atras < 10; atras++) {
          const uno = poste(31, j + 1 + atras, 0),
            { P, en } = mirando(tierra, [uno]).camara,
            e = uno.en;
          if (e.d > 0 || !e.k) continue;
          // The back edge of the hill, on the screen.
          en(e.u, e.v - (atras + 0.5) * C, nivel * ALZA);
          const cubre = (e.y - P.y) / e.s;
          if (Math.abs(cubre) < 4) continue;
          expect(e.tapa === NADIE).toBe(cubre < 0);
          if (cubre < 0) libres++;
          else tapados++;
        }
      }
    expect(tapados).toBeGreaterThan(60);
    expect(libres).toBeGreaterThan(60);
  });

  it('hides at the sides what is behind a hill that is nearer to the middle', () => {
    for (const lado of [-1, 1]) {
      const tierra = new Int8Array(N),
        pino = poste(32 + lado * 12.4 - 0.5, 16, 0, 60);
      for (let j = 12; j < 15; j++)
        for (let i = 9; i < 12; i++) tierra[celda(32 + lado * i - +(lado < 0), j)] = 2;
      const { g } = mirando(tierra, [pino], 13.2 * C);
      expect(g.terrazas.length).toBeGreaterThan(0);
      expect(pino.en.tapa).not.toBe(NADIE);
    }
  });

  it('does not lose what stands in a hollow behind the back of the same terrace', () => {
    for (const nivel of [1, 4])
      for (const hueco of [1, 2, 3]) {
        const tierra = new Int8Array(N);
        for (let j = 14; j < 24; j++)
          for (let i = 26; i < 38; i++)
            if (j < 16 || j >= 16 + hueco || i < 29 || i > 34) tierra[celda(i, j)] = nivel;
        const arbol = poste(31, 16, 0, 130),
          { g } = mirando(tierra, [arbol]),
          suya = g.lugarDe[1][(15 - g.j0) * NU + 31 - g.i0];
        expect(suya).toBeGreaterThan(-1);
        // From inside of a deep one, nothing comes out.
        if (nivel === 1) expect(arbol.en.tapa).toBeGreaterThan(suya);
        else expect(arbol.en.tapa).toBe(suya);
      }
  });

  it('hides a house behind a hill that goes on past the horizon', () => {
    const tierra = new Int8Array(N),
      camara = crearCamara(),
      { cam, encuadrar } = camara,
      casa = poste(32, 16, 0, 156);
    for (let j = 15; j < 40; j++)
      for (let i = 24; i < 41; i++)
        if (j < 16 || j > 38 || i < 28 || i > 36) tierra[celda(i, j)] = 1;
    encuadrar(32 * C, 700, 1, 1663, 751);
    const g = separar(
      { tierra, agua: NADA, camino: NADA, enPlaza: NADA },
      { i: 0, j: Math.floor(cam.desde / C) },
      crearContornos(),
    );
    crearAlaVista(camara).mirar(g, [casa]);
    expect(casa.en.d).toBeLessThan(0);
    expect(casa.en.tapa).toBe(g.lugarDe[1][(15 - g.j0) * NU + 32 - g.i0]);
  });

  it('hides a long pier behind the hill in front of it, where its far end has just changed turn', () => {
    const camara = crearCamara(),
      { cam, encuadrar } = camara,
      aLaVista = crearAlaVista(camara);
    let vistos = 0;
    for (let v = 1000; v < 1000 + 3 * C; v += 10) {
      encuadrar(32 * C, v, 0.72, 1663, 751);
      // The window of cells begins up to three rows before the place where the turn changes.
      const j0 = 3 * Math.floor(cam.desde / C / 3),
        fila = Math.floor((cam.desde - 1) / C),
        tierra = new Int8Array(N),
        muelle = cosa({
          u: 32.5 * C,
          v: mod(fila, NV) * C + 2,
          nivel: 0,
          media: C / 2 + 20,
          alto: 60,
          hondo: 14,
          pinta: () => undefined,
        });
      if (fila < j0) continue;
      for (let j = fila - 17; j < fila - 14; j++)
        for (let i = 28; i < 38; i++) tierra[celda(i, j)] = 3;
      const g = separar(
        { tierra, agua: NADA, camino: NADA, enPlaza: NADA },
        { i: 0, j: j0 },
        crearContornos(),
      );
      aLaVista.mirar(g, [muelle]);
      const visto = aLaVista.lista.find((o) => o.en.asoma);
      if (!visto) continue;
      vistos++;
      expect(visto.en.tapa).toBe(g.lugarDe[1][(fila + NV - 15 - g.j0) * NU + 32 - g.i0]);
    }
    expect(vistos).toBeGreaterThan(3);
  });

  it('keeps a tall house until its roof is out below, also when its foot has changed turn', () => {
    const camara = crearCamara(),
      { cam, P, en, encuadrar } = camara,
      aLaVista = crearAlaVista(camara),
      contornos = crearContornos();
    let otraVuelta = 0;
    for (const [W, H] of [
      [1663, 751],
      [2560, 1316],
      [390, 844],
    ])
      for (const zoom of [0.72, 1])
        for (const nivel of [0, 4]) {
          const tierra = new Int8Array(N).fill(nivel),
            casa = cosa({
              u: 32.5 * C,
              v: 22.5 * C,
              nivel,
              media: 60,
              alto: 299,
              pinta: () => undefined,
            });
          let sigue = true;
          encuadrar(casa.u, casa.v, zoom, W, H);
          // From where its foot goes out below.
          for (let v = casa.v - cam.bAbajo; sigue; v += 40) {
            encuadrar(casa.u, v, zoom, W, H);
            const g = separar(
              { tierra, agua: NADA, camino: NADA, enPlaza: NADA },
              { i: 0, j: 3 * Math.floor(cam.desde / C / 3) },
              contornos,
            );
            aLaVista.mirar(g, [casa]);
            const cerca = aLaVista.lista.find((o) => o.en.d < 0);
            if (cerca?.en.dv) otraVuelta++;
            en(casa.u, casa.v, nivel * ALZA);
            sigue = P.y - 299 * P.s < H;
            if (sigue) expect(cerca).toBeTruthy();
          }
        }
    expect(otraVuelta).toBeGreaterThan(3);
  });

  it('paints what is wide at both sides of the screen when both ends of the world are there', () => {
    const camara = crearCamara(),
      { cam, P, en, encuadrar } = camara,
      aLaVista = crearAlaVista(camara),
      tierra = new Int8Array(N);
    let alOtroLado = 0;
    for (const [W, H] of [
      [1663, 751],
      [3396, 1231],
    ])
      for (const media of [122, 400])
        for (let u = 0; u < MU; u += C) {
          encuadrar(u, 20 * C, 0.72, W, H);
          const g = separar(
              { tierra, agua: NADA, camino: NADA, enPlaza: NADA },
              { i: Math.floor((u - MU / 2) / C), j: Math.floor(cam.desde / C) },
              crearContornos(),
            ),
            ancha = cosa({
              u: 32 * C,
              v: 30 * C,
              nivel: 0,
              media,
              alto: 100,
              pinta: () => undefined,
            });
          aLaVista.mirar(g, [ancha]);
          const { v } = ancha.en,
            vistas = aLaVista.lista.map((o) => Math.round(o.en.u / 10));
          for (const du of [-MU, 0, MU]) {
            const suyo = ancha.en.u + du,
              x = (a: number) => (en(suyo + a, v, 0, true), P.x);
            if (Math.abs(suyo - cam.u) > 1.2 * MU || x(media) < 0 || x(-media) > W) continue;
            expect(vistas).toContain(Math.round(suyo / 10));
            if (du) alOtroLado++;
          }
        }
    expect(alOtroLado).toBeGreaterThan(20);
  });

  it('gives only what is seen: not a house behind a hill', () => {
    const tierra = new Int8Array(N);
    for (let j = 18; j < 20; j++) for (let i = 28; i < 38; i++) tierra[celda(i, j)] = 3;
    const casa = poste(32, 20, 0),
      { aLaVista, g } = mirando(tierra, [casa]),
      { x, y, s } = casa.en,
      lugar = (i: number, j: number) => {
        const c = g.de[(j - g.j0) * NU + i - g.i0];
        return { i, j, c, u: (i + 0.5) * C, v: (j + 0.5) * C, nivel: tierra[c] };
      };
    expect(casa.en.tapa).not.toBe(NADIE);
    // Its foot is under the hill, and its roof is over it.
    expect(aLaVista.en({ x, y: y - 0.2 * ALZA * s, p: lugar(32, 19) }, () => true)).toBeNull();
    expect(aLaVista.en({ x, y: y - 100 * s, p: lugar(32, 24) }, () => true)).toBe(casa);
    expect(aLaVista.en({ x, y: y - 100 * s, p: null }, () => true)).toBe(casa);
  });
});

describe('contornos', () => {
  it('does not trace again what the window did not cut', () => {
    const contornos = crearContornos(),
      desde = (i0: number, j0: number) => {
        const m = new Uint8Array(N);
        for (const [i, j] of [
          [30, 20],
          [31, 20],
          [31, 21],
        ])
          m[(j - j0) * NU + i - i0] = 1;
        return contornos(m, i0, j0, { margen: 2 });
      };
    expect(desde(2, 3)).toBe(desde(0, 0));
    expect(desde(-4, 6)[0].u0).toBeGreaterThan(29 * C);
  });
});
