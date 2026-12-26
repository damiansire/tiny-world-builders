/* Land: the squares go one step up or down. Below zero there is water. */
import { limitar } from '../../../../drawings/azar';
import { TEXTS } from '../../texts';
import { lugar } from '../derivar';
import { superficie, type Apuntado } from '../guia';
import { ESCALON, TOPE, U } from '../iso';
import { CELDAS, EN_OBRA, alto, bloque, celda, piso, xDe, yDe } from '../mapa';
import { NADA, type Herramienta, type Taller } from './herramienta';

const T = TEXTS.land,
  /** How far from the hand it reaches, in squares: near a border, it takes both. */
  BROCHA = 0.82;
interface Plan {
  readonly sube: boolean;
  /** No square goes past the height that the first one gets: a stroke makes a terrace, not a peak. */
  readonly meta: number;
  readonly vistas: Set<number>;
}
/** The squares that it takes, from the nearest one. */
function brocha({ x, y, fx, fy }: Apuntado): number[] {
  const lejos = (c: number): number => Math.hypot(xDe(c) + 0.5 - fx, yDe(c) + 0.5 - fy);
  return bloque({ x: x - 1, y: y - 1 }, 3)
    .filter((c) => c === celda(x, y) || lejos(c) < BROCHA)
    .sort((a, b) => lejos(a) - lejos(b));
}

export function crearTierra({ mundo, vista, frame }: Taller): Herramienta {
  const { terreno, ocupadas } = mundo;
  let plan: Plan | null = null;
  const subir = (): boolean => frame.variant('tierra') !== 'bajar';

  const metaDe = ({ x, y }: Apuntado, sube: boolean): number =>
    limitar(alto(terreno(), celda(x, y)) + (sube ? 1 : -1), -1, TOPE);
  /** The ones that go one step towards `meta`. */
  const lasQueVan = (cs: readonly number[], sube: boolean, meta: number): readonly number[] =>
    cs.filter((c) => {
      const h = alto(terreno(), c);
      return CELDAS.has(c) && !EN_OBRA.has(c) && (sube ? h < meta : h > meta);
    });
  /** What happens to a square that changes. */
  function pasara(c: number, sube: boolean): string {
    const h = alto(terreno(), c);
    if (sube) return h < 0 ? T.dry : T.up;
    return h ? T.down : T.wet;
  }
  /** Each square answers: it jumps, and something flies out of it. */
  function responder(c: number): void {
    const t = terreno(),
      casa = ocupadas().get(c);
    vista.guia.brincar(c, vista.tiempos.ahora());
    vista.motas.soplar(
      alto(t, c) < 0 ? 'gota' : 'tierra',
      (xDe(c) + 0.5) * U,
      (yDe(c) + 0.5) * U,
      piso(t, c) * ESCALON,
      4,
    );
    if (casa) vista.tiempos.golpear(`casa${casa.id}`);
  }
  return {
    pasa({ p }) {
      if (!p) return false;
      plan ??= { sube: subir(), meta: metaDe(p, subir()), vistas: new Set() };
      const { sube, meta, vistas } = plan,
        t = new Map(terreno()),
        nuevas = brocha(p).filter((c) => !vistas.has(c)),
        cambian = lasQueVan(nuevas, sube, meta);
      for (const c of nuevas) vistas.add(c);
      if (!cambian.length) return false;
      for (const c of cambian) t.set(c, alto(t, c) + (sube ? 1 : -1));
      terreno.set(t);
      cambian.forEach(responder);
      return true;
    },
    olvida() {
      plan = null;
    },
    muestra({ p }, t, pulsada) {
      if (!p) return NADA;
      const { guia } = vista;
      if (pulsada) return { dicho: null, marcas: [guia.cuadro(p)] };
      const c = celda(p.x, p.y),
        sube = subir(),
        van = lasQueVan(brocha(p), sube, metaDe(p, sube));
      if (!van.length) {
        const no = EN_OBRA.has(c) ? TEXTS.not : sube ? T.top : T.water;
        return { dicho: [no, true], marcas: [guia.cuadro(p, { mal: true })] };
      }
      // The one under the hand or, when that one stays as it is, the nearest one that does not.
      const cual = van.includes(c) ? c : van[0],
        donde = lugar(cual);
      return {
        dicho: [pasara(cual, sube)],
        marcas: [guia.cuadro(donde), guia.flecha(donde, superficie(mundo, cual), sube, t)],
      };
    },
  };
}
