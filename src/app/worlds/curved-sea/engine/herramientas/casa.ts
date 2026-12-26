/* A house where it is tapped. On a house, one more floor; on the water, it will have stilts. */
import { azar } from '../../../../drawings/azar';
import { TEXTS } from '../../texts';
import { claveDeCasa, type Cosa } from '../cosas';
import { apoyar } from '../derivar';
import { lejos, mapa, type V3 } from '../esfera';
import { esDeObra } from '../inicio';
import { ANCHO } from '../partir';
import { ES_BAJO, altoEn, nivelEn, type Nivel } from '../suelo';
import type { Casa, CasaEnPie, Estilo } from '../tipos';
import { marcar, type Herramienta, type Punta, type Taller } from './herramienta';

const T = TEXTS.house;
export const ESTILOS: readonly Estilo[] = ['gema', 'hongo', 'taller'];
const PISOS = 3;
/** The widths go by steps: each one is a picture that is kept. */
const ANCHOS = [104, 112, 120, 128, 136];

interface Prueba {
  /** The house that would be there, and whether it was there already. */
  readonly casa: CasaEnPie;
  readonly sube: boolean;
  readonly mal: string | null;
}

export function crearCasa({
  mundo,
  vista,
  frame,
  siguiente,
  numero,
  sacudir,
}: Taller): Herramienta {
  const { tiempos, motas, camara, apuntar, enPie, dibujos } = vista;

  function estorba(p: V3, nivel: Nivel, ancho: number): string | null {
    const islas = mundo.islas(),
      r = ancho / 2;
    if (esDeObra(p, r * 0.5)) return T.built;
    if (mundo.barrio().hay(p, 130, (c) => lejos(c.p, p) < (c.ancho + ancho) * 0.44)) return T.near;
    if (mundo.pisadas().hay(p, ANCHO + 24)) return T.path;
    if (altoEn(p, islas) < ES_BAJO) return T.deep;
    const m = mapa(p, camara.cam.f),
      alrededor = [0, 1, 2, 3, 4, 5].map((k) => {
        const a = (k * Math.PI) / 3;
        return nivelEn(m.p(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.55), islas);
      }),
      enLoAlto = nivel > 2 || alrededor.some((n) => n > 2);
    return enLoAlto && alrededor.some((n) => n !== nivel) ? T.edge : null;
  }
  function probar(q: Punta): Prueba | null {
    const ya = apuntar.casa(q.x, q.y)?.casa;
    if (ya) return { casa: ya, sube: true, mal: ya.pisos >= PISOS ? T.top : null };
    if (!q.p) return null;
    const id = siguiente(),
      ancho = ANCHOS[Math.floor(azar(id) * ANCHOS.length)],
      estilo = ESTILOS.find((e) => e === frame.variant('casa')) ?? ESTILOS[0],
      casa: Casa = { id, c: id, p: q.p.p, estilo, ancho, pisos: 1 };
    return {
      casa: apoyar(casa, mundo.islas()),
      sube: false,
      mal: estorba(q.p.p, q.p.nivel, ancho),
    };
  }
  function festejar({ p, alto }: CasaEnPie): void {
    motas.polvo(p, alto, 14, 130);
    sacudir(p, 190, 0.7);
  }

  return {
    pasa: () => false,
    suelta(q) {
      const prueba = probar(q);
      if (!prueba || prueba.mal) return false;
      const { sube, casa } = prueba,
        { id, c, p, estilo, ancho, pisos } = casa;
      if (sube) {
        mundo.casas.update((l) => l.map((h) => (h.id === id ? { ...h, pisos: h.pisos + 1 } : h)));
        tiempos.estirar(claveDeCasa(id));
        motas.hojas(p, casa.alto + 90, 8);
      } else {
        numero();
        mundo.casas.update((l) => [...l, { id, c, p, estilo, ancho, pisos }]);
        if (casa.pilotes) motas.gotas(p, 10);
      }
      festejar(casa);
      return true;
    },
    olvida: () => undefined,
    muestra(c, q) {
      const prueba = q && probar(q);
      if (!prueba) return null;
      const { casa, sube, mal } = prueba,
        { p, alto, ancho, pilotes } = casa;
      marcar(c, vista, p, alto - (pilotes ? 20 : 0), ancho * 0.61, !mal);
      if (!sube) {
        const hoja = dibujos.casa(casa),
          previa: Cosa = {
            clave: 'previa',
            p,
            nivel: casa.nivel,
            alto,
            e: 1,
            sombra: 0,
            hoja: () => hoja,
            tapa: 0,
            chica: true,
            casa,
          };
        enPie.pintar(c, previa, mal ? 0.35 : 0.72);
      }
      return mal ? [mal, true] : [sube ? T.floor : pilotes ? T.stilts : T.here];
    },
  };
}
