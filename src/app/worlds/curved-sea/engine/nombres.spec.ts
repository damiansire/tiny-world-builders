import { unidad } from './esfera';
import { crearNombres } from './nombres';

/** Places of a path, one after the other. */
const [colina, playa, agua, orilla] = [0, 1, 2, 3].map((x) => unidad([x, 0, 10]));

describe('the names of what is worked out again', () => {
  it('are of the thing that keeps more places, also when it is not the first one', () => {
    const nombrar = crearNombres(),
      [antes] = nombrar([{ letra: 't', lugares: [colina, playa, agua, orilla] }]),
      [corta, larga] = nombrar([
        { letra: 't', lugares: [colina] },
        { letra: 't', lugares: [agua, orilla] },
      ]);
    expect(larga).toBe(antes);
    expect(corta).not.toBe(antes);
  });

  it('are never the same for two things, also when the second one had none', () => {
    const nombrar = crearNombres(),
      [antes] = nombrar([{ letra: 't', lugares: [colina, playa] }]),
      [una, otra] = nombrar([
        { letra: 't', lugares: [colina, playa], antes },
        { letra: 't', lugares: [orilla], antes },
      ]);
    expect(una).toBe(antes);
    expect(otra).not.toBe(antes);
  });

  it('are never of a thing of another kind, that was in the same place', () => {
    const nombrar = crearNombres(),
      [, piedras] = nombrar([
        { letra: 't', lugares: [playa] },
        { letra: 'a', lugares: [agua, orilla] },
      ]);
    // The shore moves a step: the beach is not there.
    expect(nombrar([{ letra: 'a', lugares: [playa, agua] }])).toEqual([piedras]);
  });
});
