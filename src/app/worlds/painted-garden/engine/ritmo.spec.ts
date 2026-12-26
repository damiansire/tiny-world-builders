import { crearRitmo } from './ritmo';

it('leaves out the wind, and then the pixels, only while the frames do not arrive', () => {
  const ritmo = crearRitmo();
  let ms = 900;
  const pasan = (segundos: number, cada: number): number => {
    // Nobody was looking at the page: it begins to count again.
    ms += 60000;
    for (const fin = ms + segundos * 1000; ms < fin;) ritmo.contar((ms += cada));
    return ritmo.nivel();
  };
  for (ritmo.contar(ms), ms += 700; ms < 6000; ms += 33) ritmo.contar(ms);
  expect(ritmo.nivel()).toBe(0); // It opened slowly, on a screen of 30.
  expect(pasan(10, 16.7)).toBe(0);
  expect(pasan(5, 33)).toBe(0);
  expect(pasan(4.5, 150)).toBe(1);
  expect(pasan(5, 30)).toBe(1);
  expect(pasan(5, 150)).toBe(2);
  expect(pasan(7, 16.7)).toBe(0);
});
