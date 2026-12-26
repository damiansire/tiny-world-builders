/* The two houses with four corners, the gem and the workshop, as a list of pieces. */
import { azar } from '../../../../drawings/azar';
import { P, type Punto } from '../iso';
import { barril, cajon, engranaje, farol, hiedra, maceta, mata, toldo } from './adornos';
import { escalones, puerta, ventana, type OpcionesDeVentana } from './aberturas';
import { PISO, hasta, type Fachada, type Pieza } from './fachada';
import { piezasDeHongo } from './hongo';
import { chimenea, muro, pieDePiedra } from './muros';
import { techoDeGema, techoDeTaller } from './techos';
import { CREMA, linea, trazo, type Lienzo } from './trazos';
import { caja, cilindro, dosParedes, type Pared } from './volumen';

/** From the middle of a house to its walls. */
const A = 38,
  /** How tall the stone under it is. */
  PIE = 7;

export function piezasDeCasa(casa: Fachada): readonly Pieza[] {
  return casa.estilo === 'hongo' ? piezasDeHongo(casa) : piezasCuadradas(casa);
}

/** The two styles with four corners: the gem and the workshop. */
function piezasCuadradas({ estilo, pisos, puerta: lado, semilla: s }: Fachada): readonly Pieza[] {
  const gema = estilo === 'gema',
    izquierda = lado === 'i',
    techo = PIE + hasta(pisos),
    v = Math.floor(azar(s * 7.7) * 3),
    flores = [
      ['#ff8fc0', '#fff3df'],
      ['#ffc64f', '#ff7a6b'],
      ['#c9a4f5', '#fff3df'],
    ][v];
  /** The wall with the door, and the other one. */
  const paredes = (z: number): readonly [Pared, Pared] => {
    const [i, d] = dosParedes(A, z);
    return izquierda ? [i, d] : [d, i];
  };
  /** Along the wall of the door, from its far end: that one is the left corner in one and the right in the other. */
  const lejos = (u: number): number => (izquierda ? u : A * 2 - u),
    enLaPuerta = lejos(24),
    [f0, g0] = paredes(0);
  const piezas: Pieza[] = [];
  const pone = (en: Punto, dibujar: (c: Lienzo) => void, quieta = false): void => {
    piezas.push({ x: en[0], y: en[1], dibujar, quieta });
  };

  const abertura: OpcionesDeVentana = gema
    ? { arco: 8, postigos: ['#4fb39c', '#8f7bd0', '#e8875a'][v] }
    : { w: 21, h: 21, marco: CREMA };
  function planta(p: number): void {
    const z = PIE + hasta(p),
      alto = hasta(p + 1) - hasta(p),
      ultimo = p === pisos - 1,
      [f, g] = paredes(z),
      vano = { ...abertura, semilla: s + p, flores };
    pone(g.p(A, PISO / 2), (c) => muro(c, g, alto, !gema, s + p * 3 + 40, ultimo));
    pone(f.p(A, PISO / 2), (c) => muro(c, f, alto, !gema, s + p * 3, ultimo));
    if (!p) {
      pone(f.p(enLaPuerta, 18), (c) => {
        puerta(c, f, enLaPuerta, gema ? '#49ad98' : '#e58240');
        farol(c, f, lejos(43), 27);
      });
      pone(f.p(lejos(59), 22), (c) =>
        ventana(c, f, lejos(59), 14, {
          ...vano,
          ...(gema ? { w: 14, postigos: null } : { w: 20 }),
          jardinera: true,
        }),
      );
    } else
      for (const u of [20, 56])
        pone(f.p(lejos(u), 24), (c) =>
          ventana(c, f, lejos(u), 14, {
            ...vano,
            w: gema ? 15 : 20,
            jardinera: u === 20 || v === 1,
            cortina: v === 0 ? '#ff9fc4' : null,
          }),
        );
    if (!gema && !p)
      pone(g.p(A, 22), (c) => {
        ventana(c, g, 38, 12, { ...vano, w: 40, h: 25 });
        g.en(c, () => {
          c.beginPath();
          for (const x of [28, 48]) {
            c.moveTo(x, -12);
            c.lineTo(x, -37);
          }
          trazo(c, 2, g.tono(CREMA));
        });
      });
    else
      for (const u of [20, 56])
        pone(g.p(u, 24), (c) =>
          ventana(c, g, u, 14, {
            ...vano,
            w: gema ? 15 : 18,
            jardinera: gema && (u === 56) === (p % 2 === 0),
          }),
        );
    // The beam between two floors.
    if (p)
      pone([0, -z], (c) => {
        for (const h of [f, g])
          h.caja(c, [-2, A * 2 + 2, -3, 2.4, 0, 2.6], gema ? '#e9bd93' : '#b9814f', {
            tinta: 1.3,
          });
      });
  }

  function adornosDeGema(c: Lienzo): void {
    hiedra(c, g0, izquierda ? 70 : 8, {
      ancho: 17,
      alto: 30 + pisos * 16,
      semilla: s,
      flores: [v === 1 ? '#ffc64f' : '#ff9fc4'],
    });
    for (const l of [-13, 13])
      linea(c, [f0.p(enLaPuerta + l, PIE + 32, 0), f0.p(enLaPuerta + l, PIE + 38, 8)], 2);
    f0.caja(c, [enLaPuerta - 16, enLaPuerta + 16, PIE + 39, PIE + 42, 0, 11], '#e0498f', {
      tinta: 1.5,
    });
    maceta(c, izquierda ? [2, A + 15] : [A + 15, 2], s + 3);
    mata(c, g0.p(30, 0, 8), {
      ancho: 34,
      alto: 13,
      semilla: s + 9,
      flores,
      pendiente: izquierda ? -0.5 : 0.5,
    });
  }
  function adornosDeTaller(c: Lienzo): void {
    toldo(c, f0, [enLaPuerta - 20, enLaPuerta + 20], { z: PIE + 52, sale: 21, cae: 11 });
    cajon(c, f0, lejos(59), { ancho: 17, alto: 11, fruta: v === 1 ? '#ffb23f' : '#f2647a' });
    cajon(c, f0, lejos(76), { ancho: 13, alto: 9, fruta: '#8fcf7c' });
    barril(c, izquierda ? [A + 13, 22] : [22, A + 13]);
    barril(c, izquierda ? [A + 14, 4] : [4, A + 14], 0.8);
    engranaje(c, g0, izquierda ? 66 : 10, PIE + 40);
  }

  pone([0, 0], (c) => {
    pieDePiedra(c, A + 5, PIE);
    escalones(c, f0, enLaPuerta, PIE);
  });
  for (let p = 0; p < pisos; p++) planta(p);
  pone([-6, -techo - 40], (c) => {
    const [lado, atras] = gema ? [-34, 2] : [-24, -16];
    if (izquierda) chimenea(c, lado, atras, techo + (gema ? 6 : 14), !gema);
    else chimenea(c, atras, lado, techo + (gema ? 6 : 14), !gema);
  });
  piezas.push(...(gema ? techoDeGema(techo) : techoDeTaller(techo, lado)));
  pone(f0.p(A, 20), gema ? adornosDeGema : adornosDeTaller);
  return piezas;
}

/** Stakes and a floor of boards, under a house that hangs over the water or over a drop. */
export function dibujarPilotes(c: Lienzo, hondo: number): void {
  const a = 47,
    b = a - 5;
  for (const en of [
    [-b, -b],
    [b, -b],
    [-b, b],
    [0, b],
    [b, 0],
    [b, b],
  ] as const)
    cilindro(c, en, [3.6, 3.6], [-hondo - 6, -4], '#a8704a', { tinta: 1.5, tapa: null });
  const tirante = [P(-b, b, -hondo + 4), P(0, b, -8)];
  linea(c, tirante, 4.6);
  linea(c, tirante, 2.2, '#c08a58');
  caja(c, [-a, -a, a, a, -6, 0], '#cf9d66', { tinta: 1.8 });
  for (let x = -a + 10; x < a; x += 10) linea(c, [P(x, -a, 0), P(x, a, 0)], 1, '#a5753f');
}
