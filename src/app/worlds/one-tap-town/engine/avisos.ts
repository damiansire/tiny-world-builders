/* What appeared by itself, with the line of `mundo.ts` that made it. The ones that say more go first. */
import type { Notice } from '../../../kit/frame';
import { TEXTS } from '../texts';
import type { Suceso } from './novedades';

const LINEAS: Readonly<Record<Suceso, string>> = {
  guirnalda: 'guirnaldas = computed(() => parejas(torres()), { equal: lasMismas })',
  arco: 'arco = computed(() => (camino() ? entreCasas(yo) : null))',
  patio: 'patio = computed(() => vacia() && !agua() && encerrada(yo))',
  torre: 'torre = computed(() => pisos() > 2 && sobresale(yo))',
  cascada: 'cascada = computed(() => (agua() ? c.fondos.filter(esMontana) : []))',
  vacio: 'alVacio = computed(() => (agua() ? c.frentes.filter((k) => !lados[k]) : []))',
  escalera: 'escaleras = computed(() => conecta().filter(sube))',
  muelle: 'muelle = computed(() => puente() && conecta().length < 2)',
  puente: 'puente = computed(() => camino() && agua())',
  palafito: 'palafito = computed(() => casa() && agua())',
  plaza: 'plaza = computed(() => LADOS.filter((k) => rodeada(k, igualQueYo)))',
  techo: 'techo = computed(() => lados.map((v) => trato(volumen(), v?.volumen())))',
  balcon: 'balcones = computed(() => (pisos() > 1 ? libres().filter(conVista) : []))',
  puerta: 'puerta = computed(() => libres().find(daAlCamino) ?? otraPuerta(yo, libres()))',
  bosque: 'brota = computed(() => loQueBrota(yo))',
  brota: 'brota = computed(() => loQueBrota(yo))',
  farol: 'farol = computed(() => camino() && !puente() && conecta().length === 1)',
};
const aviso = (que: Suceso): Notice => ({ text: TEXTS.notices[que], code: LINEAS[que] });
export const AVISOS = Object.fromEntries(
  (Object.keys(LINEAS) as Suceso[]).map((que) => [que, aviso(que)]),
) as Readonly<Record<Suceso, Notice>>;
