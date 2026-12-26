/* The mushroom: a round tower with a cap that is seen from above. */
import { azar } from '../../../../drawings/azar';
import { P, type Punto } from '../iso';
import { maceta, mata } from './adornos';
import { escalones, puerta } from './aberturas';
import { hasta, type Fachada, type Pieza } from './fachada';
import { sombrero } from './sombrero';
import {
  FLORES,
  MADERA,
  PIEDRA,
  TAU,
  VIDRIO,
  bola,
  cara,
  pintar,
  placa,
  recortar,
  sombra,
  trazo,
  type Lienzo,
} from './trazos';
import { Pared, cilindro, enCilindro, juntas, type Lamina } from './volumen';

const PIE = 6,
  /** How wide it is at its foot and under the cap. */
  ABAJO = 35,
  ARRIBA = 30,
  MARCO = '#d99c68';
const radianes = (grados: number): number => (grados * Math.PI) / 180;

export function piezasDeHongo({ pisos, puerta: lado, semilla: s }: Fachada): readonly Pieza[] {
  const techo = PIE + hasta(pisos),
    izquierda = lado === 'i',
    v = Math.floor(azar(s * 7.7) * 3),
    rojo = ['#e0623f', '#e3527a', '#d9813a'][v],
    /** Where the door looks, and where the window of the ground floor does. */
    frente = izquierda ? 72 : 18,
    costado = izquierda ? 20 : 70,
    radio = (z: number): number => ABAJO + ((ARRIBA - ABAJO) * (z - PIE)) / (techo - PIE);
  const piezas: Pieza[] = [];
  const pone = ([x, y]: Punto, dibujar: (c: Lienzo) => void): void => {
    piezas.push({ x, y, dibujar });
  };

  pone([0, 0], (c) => {
    cilindro(c, [0, 0], [ABAJO + 6, ABAJO + 6], [0, PIE], PIEDRA, {
      tinta: 2,
      dentro: (q) => juntas(c, q, 13, PIE, sombra(PIEDRA, 0.4)),
    });
    const x = Math.cos(radianes(frente)) * 34,
      y = Math.sin(radianes(frente)) * 34;
    escalones(
      c,
      izquierda ? new Pared('i', x - 14, y, 0, 28) : new Pared('d', x, y + 14, 0, 28),
      14,
      PIE,
      13,
    );
  });

  function planta(p: number): void {
    const z = PIE + hasta(p),
      z1 = PIE + hasta(p + 1);
    pone([0, -z - 24], (c) =>
      cilindro(c, [0, 0], [radio(z), radio(z1)], [z, z1], '#f9e6c8', {
        panza: p ? 0 : 3,
        tapa: null,
        dentro({ ax, ay, R }) {
          for (let k = 0; k < 7; k++) {
            const x = ax + (azar(s + k * 3 + p) - 0.5) * R * 1.7,
              y = ay + 16 + azar(s + k * 5 + p) * 40;
            placa(c, [x, y, 9, 3.4], 1.6, 'rgba(205,150,110,.42)');
            placa(c, [x + 4, y + 4.6, 8, 3.4], 1.6, 'rgba(205,150,110,.34)');
          }
          if (p < pisos - 1) return;
          c.beginPath();
          c.ellipse(ax, ay + 15, R * 1.02, R * 0.56, 0, 0, TAU);
          pintar(c, 'rgba(92,48,110,.24)');
        },
      }),
    );
    const ojo = (grados: number, zz: number, conFlores: boolean): void =>
      pone(grados > 45 ? P(10, 24, zz) : P(24, 10, zz), (c) =>
        enCilindro(c, radio(zz), grados, zz, () =>
          ojoDeBuey(c, grados > 45, conFlores ? [FLORES[v], '#fff3df'] : null, s + p + grados),
        ),
      );
    if (p) {
      pone([0, -z], (c) =>
        cilindro(c, [0, 0], [radio(z) + 2.4, radio(z) + 2.4], [z - 3, z + 3], MADERA, {
          tinta: 1.6,
          tapa: null,
        }),
      );
      ojo(66, z + 24, p % 2 === 1);
      ojo(18, z + 24, p % 2 === 0);
      return;
    }
    const redonda: Lamina = {
      tono: (color, t = 0.24) => (izquierda ? color : sombra(color, t * 0.8)),
      en: (_, dibujar) => dibujar(),
    };
    pone(P(20, 24, z + 16), (c) =>
      enCilindro(c, radio(z), frente, z, () =>
        puerta(c, redonda, 0, v === 1 ? '#8f7bd0' : '#49ad98', { marco: MARCO }),
      ),
    );
    ojo(costado, z + 25, true);
  }

  for (let p = 0; p < pisos; p++) planta(p);
  pone([20, -techo - 60], (c) => chimeneaTorcida(c, ...P(14, -36, techo + 52)));
  pone([0, -techo - 24], (c) => sombrero(c, techo, rojo));
  pone([0, -10], (c) => {
    const [x, y] = izquierda ? P(40, 12) : P(12, 40);
    mata(c, [x, y + 3], {
      ancho: 36,
      alto: 15,
      semilla: s + 5,
      flores: [FLORES[v + 2], '#fff3df'],
      pendiente: izquierda ? -0.5 : 0.5,
    });
    maceta(c, izquierda ? [-14, 46] : [46, -14], s + 2, '#8f7bd0');
  });
  return piezas;
}

/** A round window. */
function ojoDeBuey(
  c: Lienzo,
  alSol: boolean,
  flores: readonly string[] | null,
  semilla: number,
): void {
  const tono = (color: string): string => (alSol ? color : sombra(color, 0.2)),
    r = 9.4;
  bola(c, 0, 0, 12.4, tono(MARCO), 1.7);
  bola(c, 0, 0, r, tono(VIDRIO), 1.1);
  recortar(
    c,
    () => {
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
    },
    () => {
      c.fillStyle = tono('#ffb95a');
      c.fillRect(-10, 1, 20, 12);
      const brillo: readonly Punto[] = [[0, -10], [5, -10], [-5, 10], [-10, 10]]; // prettier-ignore
      cara(c, brillo, 'rgba(255,255,255,.6)');
    },
  );
  c.beginPath();
  c.moveTo(-r, 0);
  c.lineTo(r, 0);
  c.moveTo(0, -r);
  c.lineTo(0, r);
  trazo(c, 2.2, tono(MARCO));
  if (!flores) return;
  placa(c, [-12, 10, 24, 6.4], 1.6, tono(MADERA), { tinta: 1 });
  mata(c, [0, 11], { ancho: 24, alto: 9, semilla, flores });
}
function chimeneaTorcida(c: Lienzo, x: number, y: number): void {
  c.beginPath();
  c.moveTo(x - 5, y + 22);
  c.quadraticCurveTo(x - 7, y - 4, x + 3, y - 18);
  c.lineTo(x + 13, y - 14);
  c.quadraticCurveTo(x + 5, y, x + 7, y + 22);
  c.closePath();
  trazo(c, 4);
  pintar(c, '#c99072');
  c.beginPath();
  c.ellipse(x + 8, y - 17, 8, 4, 0.36, 0, TAU);
  trazo(c, 3.4);
  pintar(c, '#5b4152');
}
