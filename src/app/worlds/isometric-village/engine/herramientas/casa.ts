/* House: on the grass it puts one, and on a house it adds a floor. */
import { computed, signal } from '@angular/core';
import { TEXTS } from '../../texts';
import { esSolida, type Cosa, type Ser } from '../cosa';
import { bajoCasas, buscarCamino, loQueCuelga, nivelDeCasa } from '../derivar';
import { cosaDeCasa } from '../edificar';
import { ULTIMA } from '../inicio';
import { ESCALON, P } from '../iso';
import { CELDAS, EN_OBRA, alto, bloque, piso } from '../mapa';
import type { Casa, Lugar } from '../tipos';
import { alturaDeCasa, type Estilo } from '../dibujo/fachada';
import { NADA, type Herramienta, type Muestra, type Punta, type Taller } from './herramienta';

const T = TEXTS.houses;
export const ESTILOS: readonly Estilo[] = ['gema', 'hongo', 'taller'];
export const PISOS = 3;
/** How much the ground under a house can go up and down, in steps. */
const DESNIVEL = 2;

export function crearCasa({ mundo, vista, frame }: Taller): Herramienta {
  const { casas, caminos, ocupadas, terreno } = mundo,
    { sellos, tiempos, motas, guia } = vista;

  /** Why a house cannot stand there, or null. */
  function porQueNo(donde: Lugar): string | null {
    const cs = bloque(donde, 2),
      t = terreno(),
      alturas = cs.map((c) => piso(t, c));
    if (cs.some((c) => !CELDAS.has(c))) return T.edge;
    if (cs.some((c) => EN_OBRA.has(c) || ocupadas().has(c))) return T.taken;
    if (cs.some((c) => caminos().has(c))) return TEXTS.path;
    if (Math.max(...alturas) - Math.min(...alturas) > DESNIVEL) return T.steep;
    return cs.every((c) => alto(t, c) < 0) ? T.shore : null;
  }
  // The house that would be there, with the door and the stakes that it would have. It is computed as the real
  // ones are, and only again when the hand goes to another square.
  const donde = signal<Lugar>({ x: 0, y: 0 }, { equal: (a, b) => a.x === b.x && a.y === b.y });
  /** A number is not used again: what is still about the house that went would be about the new one. */
  const ultima = signal(ULTIMA);
  const propuesta = computed((): Cosa & { readonly casa: Casa } => {
    const casa: Casa = {
        ...donde(),
        id: Math.max(ultima(), ...casas().map((h) => h.id)) + 1,
        estilo: frame.variant('casa') as Estilo,
        pisos: 1,
      },
      todas = [...casas(), casa],
      t = terreno(),
      { lado } = buscarCamino(todas, caminos(), bajoCasas(todas), t).get(casa.id)!,
      hondo = loQueCuelga([casa], t).get(casa.id) ?? 0;
    return { ...cosaDeCasa(casa, lado, hondo, nivelDeCasa(t, casa)), casa };
  });
  const fantasma = ({ dibujo, x, y, z, orden }: Cosa): Ser => ({
    en: P(x, y, z),
    // Over its own mark.
    orden: orden + 0.47,
    dibujar(c) {
      const { img, px, py, e } = sellos.sello(dibujo);
      c.globalAlpha = 0.72;
      c.drawImage(img, -px / e, -py / e, img.width / e, img.height / e);
    },
  });

  /** The house that is seen there. A tree in front of it is not its roof. */
  function tocada({ en }: Punta): (Cosa & { readonly casa: Casa }) | null {
    const o = vista.tocar(...en, (s) => esSolida(s) || !!s.planta, 'justo');
    return o?.casa ? { ...o, casa: o.casa } : null;
  }
  /** The hand holds the middle of the house. */
  const sitioDe = (p: NonNullable<Punta['p']>): Lugar => ({
    x: Math.round(p.fx - 1),
    y: Math.round(p.fy - 1),
  });

  function sobreCasa(o: Cosa & { readonly casa: Casa }): Muestra {
    const { casa } = o,
      llena = casa.pisos >= PISOS;
    return {
      dicho: [llena ? T.full : T.floor, llena],
      marcas: [guia.marca(casa, 2, o.z, { mal: llena })],
      encimaDe: P(o.x, o.y, o.z)[1] - alturaDeCasa(casa),
    };
  }
  return {
    pasa: () => false,
    suelta(q) {
      const o = tocada(q);
      if (o) {
        const { id, pisos } = o.casa;
        tiempos.golpear(o.clave);
        if (pisos >= PISOS) return false;
        casas.update((hs) => hs.map((h) => (h.id === id ? { ...h, pisos: pisos + 1 } : h)));
        tiempos.armar(id, pisos);
        return true;
      }
      if (!q.p || porQueNo(sitioDe(q.p))) return false;
      donde.set(sitioDe(q.p));
      const { casa, x, y, z } = propuesta();
      casas.update((hs) => [...hs, casa]);
      ultima.set(casa.id);
      tiempos.armar(casa.id, 0);
      motas.soplar('polvo', x, y, z);
      for (const c of bloque(casa, 2)) guia.brincar(c, tiempos.ahora());
      return true;
    },
    olvida: () => undefined,
    muestra(q) {
      const o = tocada(q);
      if (o) return sobreCasa(o);
      if (!q.p) return NADA;
      const sitio = sitioDe(q.p),
        no = porQueNo(sitio),
        z = nivelDeCasa(terreno(), sitio) * ESCALON;
      if (no) return { dicho: [no, true], marcas: [guia.marca(sitio, 2, z, { mal: true })] };
      donde.set(sitio);
      const nueva = propuesta();
      return {
        dicho: [T.here],
        marcas: [guia.marca(sitio, 2, z), fantasma(nueva)],
        encimaDe: P(nueva.x, nueva.y, z)[1] - alturaDeCasa(nueva.casa),
      };
    },
  };
}
