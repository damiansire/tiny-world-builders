import { inLanguage } from '../../kit/language';

/** What the hour says. Building says what it says in the floating islands. The code of the notices is a line of `engine/mundo.ts`. */
export const TEXTS = inLanguage({
  en: {
    clock: { dial: 'Hour of the day', run: 'Let time go by', stop: 'Stop time' },
    moments: {
      dawn: 'Dawn',
      morning: 'Morning',
      noon: 'Noon',
      afternoon: 'Afternoon',
      golden: 'Golden hour',
      dusk: 'Dusk',
      night: 'Night',
    },
    notices: {
      rayos: 'The sun goes down: its beams appear',
      ventanas: 'It gets dark: the windows light up',
      luciernagas: 'The moon comes up: fireflies are out',
      reflejo: 'The water takes the color of the sky',
      sombra: 'You move the hour, and all the shadows move',
      tapa: 'What is new has a shadow too',
    },
  },
  es: {
    clock: { dial: 'Hora del día', run: 'Dejar pasar el tiempo', stop: 'Parar el tiempo' },
    moments: {
      dawn: 'Amanecer',
      morning: 'Mañana',
      noon: 'Mediodía',
      afternoon: 'Tarde',
      golden: 'Hora dorada',
      dusk: 'Crepúsculo',
      night: 'Noche',
    },
    notices: {
      rayos: 'El sol baja: aparecen los rayos',
      ventanas: 'Oscurece: se encienden las ventanas',
      luciernagas: 'Sale la luna: vuelan luciérnagas',
      reflejo: 'El agua toma el color del cielo',
      sombra: 'Mueves la hora y todas las sombras se mueven',
      tapa: 'Lo nuevo también hace sombra',
    },
  },
});
