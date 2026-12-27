import { inLanguage } from './language';

/** What the bars around every world say. What belongs to one world is in its own `texts.ts`. */
export const TEXTS = inLanguage({
  en: {
    undo: 'Undo',
    undoTitle: 'Undo (Ctrl+Z)',
    code: 'Code',
    codeTitle: 'The code of this page, on GitHub',
    tools: 'Tools',
    worlds: {
      open: 'Worlds',
      title: 'All the worlds',
      choose: 'Each one is built in its own way. Which one do you open?',
      here: 'You are here',
      stays: 'It opens in another tab. What you made stays here.',
    },
    skill: {
      open: 'Skill',
      openTitle: 'Make your own world with an agent',
      title: 'Make your own',
      what: 'A skill is a folder that teaches an agent, such as Claude Code, to build worlds like this one with the theme you want. Paste this to your agent, with your idea at the end:',
      prompt: (folder: string) =>
        `Copy the folder ${folder} to my skills folder. Then use that skill to make me a little world of `,
      see: 'See the skill',
      close: 'Close',
      copy: 'Copy',
      copied: 'Copied',
      selected: 'Selected: copy it',
    },
    move: { left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down' },
  },
  es: {
    undo: 'Deshacer',
    undoTitle: 'Deshacer (Ctrl+Z)',
    code: 'Código',
    codeTitle: 'El código de esta página, en GitHub',
    tools: 'Herramientas',
    worlds: {
      open: 'Mundos',
      title: 'Todos los mundos',
      choose: 'Cada uno se construye a su manera. ¿Cuál abres?',
      here: 'Estás aquí',
      stays: 'Se abre en otra pestaña. Lo que hiciste te espera aquí.',
    },
    skill: {
      open: 'Skill',
      openTitle: 'Haz tu propio mundo con un agente',
      title: 'Haz el tuyo',
      what: 'Una skill es una carpeta que le enseña a un agente, como Claude Code, a construir mundos como este con el tema que quieras. Pégale esto a tu agente, con tu idea al final:',
      prompt: (folder: string) =>
        `Copia la carpeta ${folder} en mi carpeta de skills. Después usa esa skill para hacerme un mundito de `,
      see: 'Ver la skill',
      close: 'Cerrar',
      copy: 'Copiar',
      copied: 'Copiado',
      selected: 'Seleccionado: cópialo',
    },
    move: {
      left: 'Mover a la izquierda',
      right: 'Mover a la derecha',
      up: 'Mover hacia arriba',
      down: 'Mover hacia abajo',
    },
  },
});
