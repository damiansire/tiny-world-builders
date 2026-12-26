/* How many frames really arrive. Without a graphics card, or in Firefox, thousands of blades are too many. */

/** How often it is looked at. */
const CADA_MS = 2000;
/** With fewer frames in a second than the first one the wind stops, and with fewer than the second one there are less pixels. */
const POCOS = [22, 15],
  DE_SOBRA = 55,
  /** After this many times, it does not try again. */
  INTENTOS = 3;

export function crearRitmo() {
  let nivel = 0,
    bajadas = 0,
    cuadros = 0,
    desde = 0,
    ultimo = -Infinity;
  return {
    /** What is left out: 0 is nothing, 1 the wind, 2 also most of the pixels. */
    nivel: () => nivel,
    contar(ms: number): void {
      // In a page that nobody sees there are no frames, and the first ones are slow in any computer.
      if (ms - ultimo > 1000) desde = ms + CADA_MS;
      ultimo = ms;
      if (ms <= desde) cuadros = -1;
      cuadros++;
      if (ms - desde < CADA_MS) return;
      const porSegundo = (cuadros * 1000) / (ms - desde);
      if (porSegundo < (POCOS[nivel] ?? 0)) [nivel, bajadas] = [nivel + 1, bajadas + 1];
      else if (nivel && porSegundo > DE_SOBRA && bajadas < INTENTOS) nivel--;
      [desde, cuadros] = [ms, 0];
    },
  };
}
