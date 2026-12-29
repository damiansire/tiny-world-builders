/*
 * What would happen: before it writes anything, the hand asks the rehearsal, that has the same rules. It says
 * what the piece would be, how it would look, and who else would change.
 */
import { fotografiar } from '../../../drawings/foto';
import { limitar } from '../../../drawings/azar';
import { TINTA } from '../../../drawings/pincel';
import { TEXTS } from '../texts';
import { sendero } from './empedrado';
import type { Alcance } from './alcance';
import type { Herramienta } from './escribir';
import { MAX_NIVEL, altura, ver } from './mapa';
import type { Mundo } from './mundo';
import type { PiezaVista } from './oleada';
import type { Estampas } from './plantas';
import { dibujarAtras, dibujarFrente, loQueOcupa, type Retratos } from './retratos';
import { celdas, queTocan, type Celda } from './tablero';
import { adornosDe } from './adornos';
import type { Dibujo, Lienzo, Mano, Punto } from './tipos';
import { entre, prisma } from './trazos';

const T = TEXTS.becomes;
interface Pensada {
  readonly i: number;
  readonly que: Herramienta;
  readonly variante: string;
  /** What was written when it was thought. */
  readonly sobre: Mano;
  /** What it would write, or why it cannot. With neither, it is already like that. */
  readonly mano: Mano | null;
  readonly no: string | null;
}
/** What the rules say about it. It is only asked when somebody looks: a stroke goes over many pieces. */
interface Consecuencia {
  readonly de: Pensada;
  /** The town where it was asked. */
  readonly hoy: readonly Dibujo[];
  readonly nombre: string;
  /** The other pieces that would change. */
  readonly cambian: readonly number[];
}
/** The piece as it would be, taken at `E` dots for each unit of the planet. */
interface Foto {
  readonly img: ImageBitmap;
  readonly E: number;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
export type Idea = ReturnType<typeof crearIdea>;

function comoSeLlama(d: Dibujo, que: Herramienta, mano: Mano): string {
  if (que === 'tierra')
    return mano.nivel === 0 ? T.water : mano.nivel === MAX_NIVEL ? T.snow : T.step;
  if (que === 'casa') {
    if (d.torre) return T.tower;
    if (mano.pisos > 1) return T.floor;
    return d.palafito ? T.stilts : d.techo.includes(1) ? T.joins : T.house;
  }
  if (que === 'camino') {
    if (d.puente) return d.muelle ? T.pier : T.bridge;
    return d.volumen ? T.arch : d.escaleras.length ? T.stairs : d.plaza.length ? T.square : T.path;
  }
  return que === 'plantar' && d.brota ? TEXTS.plants[d.brota] : T.erase;
}

export function crearIdea(
  mundo: Mundo,
  vistas: readonly PiezaVista[],
  alcance: Alcance,
  estampas: Estampas,
  retratos: Retratos,
  quieto: () => boolean,
) {
  let actual: Pensada | null = null,
    sabida: Consecuencia | null = null,
    foto: Foto | null = null,
    /** Since when the finger is down on it. */
    aprieta = Infinity;

  function soltarFoto(): void {
    foto?.img.close();
    foto = null;
  }
  function olvidar(): void {
    actual = sabida = null;
    aprieta = Infinity;
    mundo.idea.set(null);
    soltarFoto();
  }
  function pensar(i: number, que: Herramienta, variante: string): Pensada {
    const sobre = mundo.manos[i]();
    if (
      actual?.i === i &&
      actual.que === que &&
      actual.variante === variante &&
      actual.sobre === sobre
    )
      return actual;
    const seria = alcance.escribir(i, sobre, que, variante),
      mano = seria && 'mano' in seria ? seria.mano : null,
      no = seria && 'no' in seria ? seria.no : null;
    aprieta = Infinity;
    return (actual = { i, que, variante, sobre, mano, no });
  }
  function consecuencia(de: Pensada): Consecuencia {
    const hoy = mundo.dibujos(),
      { i, que, mano } = de;
    if (sabida?.de === de && sabida.hoy === hoy) return sabida;
    soltarFoto();
    mundo.idea.set(mano && { id: i, mano });
    // A courtyard that closes, or a row that joins another one, changes who is two pieces away.
    const cerca = queTocan(queTocan([i])),
      otra = (j: number) => mundo.ensayo.piezas[j].dibujo().clave !== hoy[j].clave;
    cerca.delete(i);
    sabida = {
      de,
      hoy,
      nombre: mano ? comoSeLlama(mundo.ensayo.piezas[i].dibujo(), que, mano) : '',
      cambian: mano ? [...cerca].filter(otra) : [],
    };
    return sabida;
  }

  function sacarFoto(c: Celda, d: Dibujo, E: number): Foto {
    const suya = loQueOcupa(c, d),
      // A tree needs more room than a house of one floor.
      { x, y, w, h } = { x: suya.x - 40, y: suya.y - 110, w: suya.w + 80, h: suya.h + 110 };
    const img = fotografiar(w * E, h * E, (g) => {
      g.setTransform(E, 0, 0, E, -x * E, -y * E);
      if (d.que === 'camino' && !d.puente) sendero(g, c, d, altura(d.nivel));
      dibujarAtras(g, c, d);
      dibujarFrente(g, c, d);
      for (const a of adornosDe(c, d)) {
        if (d.que && a.planta === 'pasto') continue;
        const [px, py] = ver(a.x, a.y, a.h),
          s = estampas.de(a.planta, a.v, E, true);
        g.drawImage(s.img, px + s.x * a.e, py + s.y * a.e, s.w * a.e, s.h * a.e);
      }
    });
    return { img, E, x, y, w, h };
  }

  return {
    pensar,
    olvidar,
    actual: () => actual,
    /** What the piece would be, in one or two words. */
    nombre: () => (actual ? consecuencia(actual).nombre : ''),
    apretar(t: number): void {
      aprieta = t;
    },
    pintar(ctx: Lienzo, t: number): void {
      if (!actual) return;
      const { i, que, mano } = actual,
        { cambian } = consecuencia(actual),
        c = celdas[i],
        nivel = vistas[i].d.nivel,
        h = altura(mano?.nivel ?? nivel),
        hunde = 3 * limitar((t - aprieta) * 12, 0, 1),
        late = quieto() ? 0 : Math.sin(t * 5) * 0.5 + 0.5;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.setLineDash([3, 8]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,246,224,0.95)';
      for (const j of cambian) {
        marco(ctx, celdas[j], altura(vistas[j].d.nivel) + 1, 0.86);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      if (que === 'tierra' && h > altura(nivel)) {
        const planta = c.q.map((p) => entre([c.x, c.y], p, 0.96));
        ctx.globalAlpha = 0.75;
        prisma(ctx, planta, [altura(nivel), h - hunde], ['#d6ebb0', '#c99f74']);
        ctx.globalAlpha = 1;
      }
      marco(ctx, c, h + 1 - hunde, 0.95);
      ctx.fillStyle = !mano
        ? 'rgba(255,125,104,0.32)'
        : que === 'tierra' && mano.nivel === 0
          ? 'rgba(98,196,203,0.7)'
          : `rgba(255,246,214,${0.26 + late * 0.12})`;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = TINTA;
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = mano ? '#fff1c9' : '#ff9a86';
      ctx.stroke();
      if (!mano || que === 'borrar' || que === 'tierra') return;
      const E = retratos.nitidez();
      if (foto?.E !== E) soltarFoto();
      foto ??= sacarFoto(c, mundo.ensayo.piezas[i].dibujo(), E);
      ctx.globalAlpha = 0.72;
      ctx.drawImage(foto.img, foto.x, foto.y + hunde, foto.w, foto.h);
      ctx.globalAlpha = 1;
    },
  };
}

/** The outline of a piece, with soft corners and `e` times its size. */
function marco(ctx: Lienzo, c: Celda, h: number, e: number): void {
  const q = c.q.map((p): Punto => ver(...entre([c.x, c.y], p, e), h));
  ctx.beginPath();
  q.forEach((p, k) => {
    const antes = entre(p, q[(k + 3) % 4], 0.16);
    if (k) ctx.lineTo(...antes);
    else ctx.moveTo(...antes);
    ctx.quadraticCurveTo(...p, ...entre(p, q[(k + 1) % 4], 0.16));
  });
  ctx.closePath();
}
