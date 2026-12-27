/* Every cut-out of this book, by its name. Two things that look the same share one. */
import { azar } from '../../../drawings/azar';
import { angieLista, dibujarAngie, dibujarVarado } from '../../../drawings/gente';
import { cargarObra } from '../../../drawings/obras';
import { TAU } from '../../../drawings/pincel';
import { dibujarPlanta } from '../../../drawings/plantas';
import { cajaDeCasa, dibujarCasa, type Porte } from './dibujo-casa';
import { barco, cima, farol, fuente, ola, voluta } from './dibujo-cosas';
import { PLANTAS } from './dibujo-plantas';
import type { Colgante } from './espacio';
import { FIJAS } from './pagina';
import type { Recorte, TallerDePapel } from './papel';
import type { Mata, NombreDeFija, NombreDePlanta } from './tipos';

export type Recortes = ReturnType<typeof crearRecortes>;

/** The buildings are made of thicker card. */
const CUERPO: Readonly<Record<NombreDeFija, number>> = {
  tesoreria: 20,
  mercado: 22,
  baliza: 12,
  remache: 18,
};
/** The step of Angie is one of these many. */
const PASOS = 10;

export function crearRecortes({ recorte }: TallerDePapel) {
  const obras = new Map(FIJAS.map(({ id }) => [id, cargarObra(id)]));
  return {
    /** How many buildings have loaded. One that has not is not there yet. */
    cargadas: (): number => [...obras.values()].filter((o) => o.lista()).length,
    obra(id: NombreDeFija): Recorte | null {
      const o = obras.get(id),
        cuerpo = CUERPO[id];
      if (!o?.lista()) return null;
      // Its thickness goes to the right, and half of it up.
      const sube = cuerpo / 2,
        caja = [-o.px, -o.py - sube, o.w + cuerpo, o.h + sube + 4] as const;
      return recorte(id, caja, (c) => o.dibujar(c), {
        cuerpo,
        borde: 3.2,
        grosor: 0,
      });
    },
    planta(que: NombreDePlanta, semilla: number): Recorte {
      const v = Math.floor(azar(semilla * 2.7) * 5),
        { caja, pinta, papel } = PLANTAS[que];
      return recorte(que + v, caja, (c) => pinta(c, v), papel);
    },
    casa(c: Porte): Recorte {
      const clave = ['casa', c.estilo, c.ancho, c.pisos, c.lado, c.patas].join('/');
      return recorte(clave, cajaDeCasa(c), (g) => dibujarCasa(g, c), { borde: 2.6, grosor: 2 });
    },
    cima: (w: number): Recorte =>
      recorte(`cima${w}`, [-w * 0.62, -w * 1.02, w * 1.36, w * 1.02 + 12], (c) => cima(c, w), {
        grosor: 3,
      }),
    farol: (): Recorte => recorte('farol', [-14, -84, 28, 92], farol, { borde: 2.4 }),
    fuente: (): Recorte => recorte('fuente', [-66, -130, 132, 156], fuente, { pliegue: 0.1 }),
    barco: (): Recorte => recorte('barco', [-46, -62, 92, 74], barco, { borde: 1.6, grosor: 1.6 }),
    ola(largo: number): Recorte {
      const w = Math.round(largo / 6) * 6;
      return recorte(`ola${w}`, [-w - 6, -12, w * 2 + 12, 20], (c) => ola(c, w), {
        borde: 1.6,
        grosor: 0,
        grano: false,
      });
    },
    voluta: (n: number): Recorte =>
      recorte(`voluta${n}`, [-15, -15, 30, 30], (c) => voluta(c, 6 + n * 2.4), {
        borde: 1.2,
        grosor: 1.2,
        grano: false,
      }),
    vecino: (cual: number): Recorte =>
      recorte(
        `vecino${cual}`,
        [-30, -56, 60, 64],
        (c) => dibujarVarado(c, cual, 1, { mira: 0, fuego: 0 }),
        { borde: 2.4, grosor: 1.8, pliegue: 0.08 },
      ),
    /** `null` until her picture has loaded. */
    angie(yaw: number, paso: number, camina: boolean): Recorte | null {
      if (!angieLista(yaw)) return null;
      const f = camina ? Math.floor(((paso % TAU) / TAU) * PASOS) : 0;
      return recorte(
        `angie${yaw}/${f}`,
        [-42, -76, 84, 84],
        (c) => dibujarAngie(c, { yaw, paso: (f / PASOS) * TAU }),
        { borde: 2.6, grosor: 1.8, grano: false },
      );
    },
    mata(que: Mata['que'], v: number): Recorte {
      if (que === 'pasto')
        return recorte(
          `mata${v}`,
          [-18, -38, 36, 44],
          (c) => dibujarPlanta(c, 'pasto', v * 3 + 1),
          { borde: 0.01, grosor: 0, grano: false },
        );
      if (que === 'flor')
        return recorte(`florcita${v}`, [-14, -46, 28, 52], (c) => dibujarPlanta(c, 'flor', v), {
          borde: 0.6,
          grosor: 0.8,
          grano: false,
        });
      return recorte(
        'piedrita',
        [-12, -10, 24, 16],
        (c) => {
          c.scale(0.55, 0.5);
          dibujarPlanta(c, 'piedra', 1);
        },
        { borde: 1.4, grosor: 1.2 },
      );
    },
    colgante: (o: Colgante): Recorte =>
      recorte(`colgante-${o.id}`, o.caja, o.dibujar, { borde: 5, grosor: 4, pliegue: 0.13 }),
  };
}
