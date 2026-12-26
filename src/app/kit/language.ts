export type Language = 'en' | 'es';

/** The first language of the browser that the page speaks. English when it speaks none of them. */
export function languageFor(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const language = tag.toLowerCase().split('-')[0];
    if (language === 'en' || language === 'es') return language;
  }
  return 'en';
}
export const LANGUAGE = languageFor(navigator.languages);
export const inLanguage = <T>(texts: Readonly<Record<Language, T>>): T => texts[LANGUAGE];
