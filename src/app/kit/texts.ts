import { inLanguage } from './language';

/** What the bars around every world say. What belongs to one world is in its own `texts.ts`. */
export const TEXTS = inLanguage({
  en: {
    undo: 'Undo',
    undoTitle: 'Undo (Ctrl+Z)',
    code: 'Code',
    codeTitle: 'The code of this page, on GitHub',
    tools: 'Tools',
    move: { left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down' },
  },
  es: {
    undo: 'Deshacer',
    undoTitle: 'Deshacer (Ctrl+Z)',
    code: 'Código',
    codeTitle: 'El código de esta página, en GitHub',
    tools: 'Herramientas',
    move: {
      left: 'Mover a la izquierda',
      right: 'Mover a la derecha',
      up: 'Mover hacia arriba',
      down: 'Mover hacia abajo',
    },
  },
});
