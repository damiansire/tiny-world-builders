/* The canvas, the clock, and everything that is on the screen: it is made here and here it is let go. */
import { crearCamara } from './camara';
import { crearAgua } from './agua';
import { crearAire } from './aire';
import { crearAngie } from './angie';
import { crearApuntar } from './apuntar';
import { crearBallena } from './ballena';
import { crearCielo } from './cielo';
import { crearCosas } from './cosas';
import { crearCuadro } from './cuadro';
import { crearDibujos } from './dibujos';
import { crearEnPie } from './en-pie';
import { crearFlotar } from './flotar';
import { crearGente } from './gente';
import { crearGlobito } from './globito';
import { crearHojas } from './hojas';
import { crearIsla } from './isla';
import { crearMirada } from './mirada';
import { crearMotas } from './motas';
import type { Mundo } from './mundo';
import { crearNave, type Timon } from './nave';
import { crearNavio } from './navio';
import { crearPlatos } from './platos';
import { crearPuentes } from './puentes';
import { crearQuietas } from './quietas';
import { crearTiempos } from './tiempos';
import { crearTrazos } from './trazos';
import type { Lienzo } from './tipos';

/** What the hand does on each frame. */
export interface EnCadaCuadro {
  /** Before anything moves. */
  avanza(dt: number): void;
  /** What it asks of the ship: null when it goes by itself, or stays. */
  timon(): Timon | null;
  /** There is a tool in the hand, and the eye looks at the ground. */
  construye(): boolean;
  /** It holds the ground: the view waits. */
  sujeta(): boolean;
  /** Over everything: the mark of the tool. */
  pinta(c: Lienzo): void;
  /** While it is, every frame is drawn. */
  ocupada(): boolean;
  /** Something of the page is over the top of the scene. */
  tapada(): boolean;
}
export type Vista = ReturnType<typeof crearVista>;

export function crearVista(escena: HTMLElement, mundo: Mundo) {
  const calma = matchMedia('(prefers-reduced-motion: reduce)'),
    quieto = () => calma.matches,
    lienzo = document.createElement('canvas'),
    ctx = lienzo.getContext('2d', { alpha: false })!;
  escena.prepend(lienzo);

  const camara = crearCamara(),
    { cam } = camara,
    trazos = crearTrazos(camara),
    tiempos = crearTiempos(quieto),
    hojas = crearHojas(camara),
    quietas = crearQuietas(camara, trazos),
    dibujos = crearDibujos(hojas),
    motas = crearMotas(camara, tiempos, quieto),
    flotar = crearFlotar(camara, tiempos);
  const barco = crearNave(mundo, motas),
    mirada = crearMirada(camara, barco, quieto),
    construye = () => mirada.construye;
  const cosas = crearCosas(mundo, dibujos, hojas),
    platos = crearPlatos(mundo, cosas),
    enPie = crearEnPie(camara, hojas, dibujos, tiempos, construye),
    angie = crearAngie(camara, hojas, mundo, mirada, flotar),
    gente = crearGente(camara, hojas, mundo, mirada, barco, flotar, tiempos),
    ballena = crearBallena(camara, hojas, dibujos, mundo, barco, flotar, motas, tiempos, quieto),
    navio = crearNavio(
      camara,
      barco,
      mirada,
      mundo,
      hojas,
      dibujos,
      flotar,
      motas,
      tiempos,
      enPie.nave,
    );
  const globito = crearGlobito(camara, mundo, mirada, barco),
    apuntar = crearApuntar(mundo, camara, cosas, enPie.sitio, hojas.hayAlgo),
    pintar = crearCuadro({
      camara,
      trazos,
      mundo,
      tiempos,
      hojas,
      quietas,
      cosas,
      cielo: crearCielo(camara, trazos, hojas, dibujos),
      agua: crearAgua(camara, trazos),
      isla: crearIsla(camara, trazos, tiempos, platos),
      puentes: crearPuentes(camara, trazos, tiempos),
      aire: crearAire(camara, hojas, dibujos, tiempos, construye),
      enPie,
      barco,
      navio,
      mirada,
      angie,
      gente,
      ballena,
      motas,
    });

  let mano: EnCadaCuadro | null = null,
    pedido = 0,
    antes = 0,
    ultimo = 0,
    visto: unknown = null;

  /** True when the scene has another size: everything has to be painted again. */
  function medir(): boolean {
    const dpr = Math.min(2, devicePixelRatio || 1),
      W = Math.round(escena.clientWidth * dpr),
      H = Math.round(escena.clientHeight * dpr);
    if (!W || !H || (cam.W === W && cam.H === H)) return false;
    lienzo.width = W;
    lienzo.height = H;
    Object.assign(cam, { W, H, dpr });
    mirada.poner();
    hojas.afinar();
    return true;
  }
  function cuadro(ms: number): void {
    pedido = requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, Math.max(0, (ms - antes) / 1000)),
      cambia = medir(),
      obra = mano?.construye() ?? false;
    antes = ms;
    if (!cam.W || !cam.H) return;
    tiempos.avanzar(dt);
    mano?.avanza(dt);
    barco.navegar(dt, mano?.timon() ?? null);
    navio.avanzar(dt);
    mirada.mirar(dt, obra, mano?.sujeta());
    angie.avanzar(dt, quieto());
    gente.avanzar(dt);
    ballena.nadar(dt);
    // With nothing in the hand and nothing sailing, half of the frames are enough for the wind.
    const enCalma =
      !cambia &&
      visto === cosas() &&
      !mano?.ocupada() &&
      !motas.hay() &&
      !tiempos.seMueve() &&
      Math.abs(barco.v) < 4 &&
      !mirada.seMueve(obra);
    if (enCalma && ms - ultimo < 30) return;
    ultimo = ms;
    visto = cosas();
    pintar(ctx);
    mano?.pinta(ctx);
    if (mirada.z < 0.75 && !(mano?.tapada() && cam.W / cam.dpr <= 700)) globito(ctx);
    hojas.ordenar(tiempos.ahora());
  }
  pedido = requestAnimationFrame((ms) => {
    antes = ultimo = ms - 16;
    cuadro(ms);
  });

  return {
    lienzo,
    camara,
    hojas,
    dibujos,
    tiempos,
    motas,
    barco,
    mirada,
    cosas,
    enPie,
    apuntar,
    quieto,
    enCadaCuadro(m: EnCadaCuadro): void {
      mano = m;
    },
    destruir(): void {
      cancelAnimationFrame(pedido);
      mano = null;
      hojas.vaciar();
      quietas.vaciar();
      lienzo.width = lienzo.height = 0;
      lienzo.remove();
    },
  };
}
