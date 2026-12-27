/* Who is outside: Angie on her walk, two neighbors, and the ships that go by. */
import { limitar } from '../../../../drawings/azar';
import { dibujarAngie, dibujarVarado } from '../../../../drawings/gente';
import { type NombreDeObra, type Obra, cargarObra } from '../../../../drawings/obras';
import type { Lienzo } from '../tipos';
import { elipse } from '../trazos';
import { SOMBRA, type SeVe, type Sitio, pararse } from './planeta';

/** From door to door, and back. */
const PARADAS: readonly Sitio[] = [
  { giro: -0.19, baja: 262 },
  { giro: -0.045, baja: 268 },
  { giro: 0.03, baja: 300 },
  { giro: 0.115, baja: 252 },
  { giro: 0.235, baja: 256 },
  { giro: 0.115, baja: 252 },
  { giro: 0.03, baja: 300 },
  { giro: -0.045, baja: 268 },
];
/** In seconds: from one to the next, and how long she stops to look. */
const CAMINA = 5.2,
  PARA = 3.4;
const suave = (k: number): number => k * k * (3 - 2 * k);

export function dondeAngie(t: number): Sitio & { readonly yaw: number; readonly paso: number } {
  const vuelta = t / (CAMINA + PARA),
    k = Math.floor(vuelta) % PARADAS.length,
    van = (vuelta % 1) * (CAMINA + PARA),
    a = PARADAS[k],
    b = PARADAS[(k + 1) % PARADAS.length],
    f = limitar(van / CAMINA, 0, 1),
    s = suave(f),
    rapidez = 6 * f * (1 - f);
  return {
    giro: a.giro + (b.giro - a.giro) * s,
    baja: a.baja + (b.baja - a.baja) * s,
    yaw: f < 1 ? Math.sign(b.giro - a.giro) * 42 * Math.min(1, rapidez * 1.5) : Math.sin(van) * 14,
    paso: s * Math.abs(b.giro - a.giro) * 190,
  };
}
export function pintarAngie(ctx: Lienzo, t: number): void {
  const angie = dondeAngie(t);
  ctx.save();
  pararse(ctx, angie, 1.45);
  elipse(ctx, 6, 0, 24, 6, SOMBRA(0.36));
  dibujarAngie(ctx, angie);
  ctx.restore();
}

const DE_PASEO = [
  { cual: 14, giro: -0.243, baja: 240, k: 0 },
  { cual: 23, giro: 0.262, baja: 222, k: 2 },
];
export function pintarPaseantes(ctx: Lienzo, t: number, seVe: SeVe): void {
  for (const { cual, giro, baja, k } of DE_PASEO) {
    if (!seVe({ giro, baja })) continue;
    ctx.save();
    pararse(ctx, { giro: giro + Math.sin(t * 0.3 + k) * 0.012, baja }, 1.5);
    elipse(ctx, 4, 0, 17, 4.5, SOMBRA(0.32));
    dibujarVarado(ctx, cual, t, { mira: Math.sin(t * 0.6 + k), fuego: 0.1 });
    ctx.restore();
  }
}

/** In parts of the screen: where it begins, how fast it goes, and how big it is. */
const NAVES = [
  { id: 'nave-a', x: 0.18, y: 0.15, rapidez: 0.011, e: 0.6 },
  { id: 'nave-b', x: 0.62, y: 0.3, rapidez: 0.008, e: 0.46 },
  { id: 'capitan', x: 0.9, y: 0.12, rapidez: 0.006, e: 0.36 },
] as const;
const EN_EL_SUELO = {
  baliza: { giro: -0.505, baja: 96, e: 1.7 },
  remache: { giro: 0.392, baja: 218, e: 1.25 },
} as const;

export function crearObras() {
  const obras = new Map<NombreDeObra, Obra>(
    [...NAVES.map((n) => n.id), ...(['baliza', 'remache'] as const)].map((id) => [id, cargarObra(id)]), // prettier-ignore
  );
  function dibujar(ctx: Lienzo, id: NombreDeObra): void {
    const obra = obras.get(id)!;
    if (obra.lista()) obra.dibujar(ctx);
  }
  return {
    /** How many are already here. */
    listas: (): number => [...obras.values()].filter((o) => o.lista()).length,
    /** The ships that go by, on a screen of w x h. */
    naves(ctx: Lienzo, t: number, w: number, h: number): void {
      NAVES.forEach(({ id, x, y, rapidez, e }, k) => {
        // It comes back by the other side.
        const u = ((x + t * rapidez) % 1.3) - 0.15,
          escala = (e * h) / 800;
        ctx.save();
        ctx.translate(u * w, y * h + Math.sin(t * 0.7 + k * 2) * 6);
        ctx.scale(escala, escala);
        ctx.rotate(-0.06 + Math.sin(t * 0.5 + k) * 0.03);
        dibujar(ctx, id);
        ctx.restore();
      });
    },
    enElSuelo(ctx: Lienzo, id: keyof typeof EN_EL_SUELO, seVe: SeVe): void {
      const sitio = EN_EL_SUELO[id];
      if (!seVe(sitio)) return;
      ctx.save();
      pararse(ctx, sitio, sitio.e);
      elipse(ctx, 6, 2, obras.get(id)!.w * 0.44, 7, SOMBRA(0.34));
      dibujar(ctx, id);
      ctx.restore();
    },
  };
}
