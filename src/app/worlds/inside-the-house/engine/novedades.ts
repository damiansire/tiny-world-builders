/* What appeared by itself after something was written. */
import type { Hogar, Mundo } from './mundo';
import type { Cosa, NombreDeCasa, Sombra } from './tipos';

export type Suceso =
  'escalera' | 'humo' | 'silla' | 'flor' | 'nombre' | 'tarea' | 'ventana' | 'lampara' | 'afuera';

/** All that is looked at to know what is new in a house. */
const foto = (h: Hogar) => ({
  casa: h.casa(),
  cosas: h.cosas(),
  vanos: h.vanos().length,
  lamparas: h.lamparas().length,
  escaleras: h.escaleras().length,
  humo: h.tubos().length > 0,
  sombras: h.sombras(),
  sillas: h.sillas(),
  flores: h.flores(),
  nombres: h.nombres(),
});
type Foto = ReturnType<typeof foto>;

/** Who hears about it. */
interface Oye {
  contar(que: Suceso): void;
  /** Something was moved or taken away: what was going to be told could be about it. */
  olvidar(): void;
  /** A new piece that somebody could use. */
  quiere(casa: NombreDeCasa, pieza: number): void;
}
export function crearNovedades(mundo: Mundo, oye: Oye): (callado?: boolean) => void {
  const habia = new Map(mundo.hogares.map((h) => [h.id, foto(h)]));
  /** With `callado`, nobody hears about it: going back is not a discovery. */
  return (callado = false) => {
    for (const h of mundo.hogares) {
      const a = habia.get(h.id)!;
      if (a.cosas === h.cosas() && a.casa === h.casa()) continue;
      const b = foto(h);
      habia.set(h.id, b);
      if (callado) continue;
      if (!soloSuma(a, b)) oye.olvidar();
      for (const que of aparecio(a, b)) oye.contar(que);
      const nueva = b.cosas.find((m) => !tiene(a, m.id) && h.tareas().some((q) => q.de === m.id));
      if (!nueva) continue;
      oye.quiere(h.id, nueva.id);
      oye.contar('tarea');
    }
  };
}
const soloSuma = (a: Foto, b: Foto): boolean =>
  b.casa.pisos >= a.casa.pisos && a.cosas.every((m) => b.cosas.includes(m));
const tiene = ({ cosas }: Foto, id: number): boolean => cosas.some((m: Cosa) => m.id === id);

/** Each one says something that is seen now and was not before: not what stopped, nor what could have been. */
function aparecio(a: Foto, b: Foto): readonly Suceso[] {
  const seCorrio = ({ de, dx, dz }: Sombra): boolean =>
    a.sombras.some((s) => s.de === de && (s.dx !== dx || s.dz !== dz));
  const pasa: Readonly<Record<Exclude<Suceso, 'tarea' | 'afuera'>, boolean>> = {
    escalera: b.casa.pisos > a.casa.pisos && b.escaleras > a.escaleras,
    ventana: b.vanos > a.vanos,
    lampara: b.lamparas > a.lamparas && b.sombras.some(seCorrio),
    humo: b.humo && !a.humo,
    silla: [...b.sillas].some(([id, giro]) => giro !== 'frente' && giro !== a.sillas.get(id)),
    flor: [...b.flores].some((id) => !a.flores.has(id)),
    nombre: b.nombres.some((n, p) => p < a.nombres.length && n !== a.nombres[p] && n !== 'vacio'),
  };
  return (Object.keys(pasa) as (keyof typeof pasa)[]).filter((k) => pasa[k]);
}

/** Whether a house has a floor lit that was dark the last time that it was seen from outside. */
export function crearDesdeAfuera(mundo: Mundo): (id: NombreDeCasa) => boolean {
  const visto = new Map(mundo.hogares.map((h) => [h.id, h.encendidos()]));
  return (id) => {
    const antes = visto.get(id)!,
      ahora = mundo.hogar(id).encendidos();
    visto.set(id, ahora);
    return ahora.some((cuantas, p) => cuantas > 0 && !antes[p]);
  };
}
