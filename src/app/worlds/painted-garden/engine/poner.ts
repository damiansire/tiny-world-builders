/* Draws one thing on its feet: the picture of what it is, leaned by the wind and by who pushed it. */
import { poner } from './lienzo';
import type { Cosa } from './cosas';
import type { crearCasas } from './dibujos/casa';
import { dibujarChorros, dibujarTarima } from './dibujos/menudas';
import { PLANTAS } from './dibujos/plantas';
import type { Estampas } from './estampas';
import type { Aire } from './pasto/viento';
import { R } from './suelo';
import type { Tiempos } from './tiempos';
import type { Lienzo } from './tipos';

/** How high over the water a wooden floor is. */
const ALTO_DE_TARIMA = 12;

export function crearPoner(
  estampas: Estampas,
  casas: ReturnType<typeof crearCasas>,
  tiempos: Tiempos,
) {
  /** Towards the rim, everything leans outwards: the planet is round. */
  const ladea = (o: Cosa, cuanto: number): number => (o.x / R) * cuanto;

  function planta(ctx: Lienzo, o: Extract<Cosa, { tipo: 'planta' }>, golpe: number, aire: Aire) {
    const { x, y, que } = o,
      { t } = aire,
      e = o.e * tiempos.crece(o.clave),
      firme = que === 'piedra',
      flota = PLANTAS[que].enAgua,
      viento = firme || flota ? 0 : aire.sopla(x, y) * (0.045 + 0.03 * Math.sin(t * 4 + x)),
      respira = firme ? 0 : Math.sin(t * 0.9 + x) * 0.006;
    ctx.rotate((flota ? 0 : ladea(o, 0.15)) + viento + respira + (firme ? 0 : golpe * 0.11));
    ctx.scale(e * (1 + golpe * 0.05), e * (1 - golpe * 0.06));
    if (flota) ctx.translate(0, Math.sin(t * 1.3 + x) * 1.2);
    poner(ctx, estampas.planta(que, o.id));
  }

  return (ctx: Lienzo, o: Cosa, aire: Aire): void => {
    const golpe = tiempos.golpe(o.clave),
      e = tiempos.crece(o.clave);
    switch (o.tipo) {
      case 'casa': {
        const edad = tiempos.edad(o.clave);
        if (o.flota) dibujarTarima(ctx, o.casa.ancho, ALTO_DE_TARIMA);
        ctx.rotate(ladea(o, 0.1));
        ctx.scale(1 + golpe * 0.045, 1 - golpe * 0.08);
        if (edad === Infinity) poner(ctx, estampas.casa(o.casa));
        else casas.dibujar(ctx, o.casa, edad);
        return;
      }
      case 'planta':
        planta(ctx, o, golpe, aire);
        return;
      case 'obra':
        ctx.rotate(ladea(o, 0.08));
        ctx.scale(1 + golpe * 0.04, 1 - golpe * 0.07);
        poner(ctx, estampas.obra(o.obra.id));
        return;
      case 'farol':
        ctx.rotate(ladea(o, 0.12) + golpe * 0.12);
        ctx.scale(e * 0.86, e * 0.86);
        poner(ctx, estampas.farol());
        return;
      case 'fuente':
        ctx.scale(e, e);
        poner(ctx, estampas.fuente());
        dibujarChorros(ctx, aire.t);
        return;
      case 'puente':
        ctx.scale(1, e);
        poner(ctx, estampas.puente(o.puente, o.parte));
    }
  };
}
