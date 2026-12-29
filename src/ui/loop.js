/** The address of a picture or a film of a stop. It is another one whenever they have been drawn again, because browsers keep them for a week. */
export const drawn = (path) => `/${path}?v=${import.meta.env.VITE_DRAWN}`;
/** The films of the stops, in seconds: the bus arrives, and then what goes on there goes round. At the end of each round it takes `blend` to run into the beginning. */
export const LOOP = { arrive: 1.5, blend: 0.5 };
/**
 * What the pictures of the first screen show, in metres: how wide and how high they are, and how much of that is
 * above the road. The page lays them under the words by these numbers, which styles.css has too (see .still there).
 */
export const START = { wide: { w: 8.7, h: 4.1, up: 3.7 }, tall: { w: 3.4, h: 7.6, up: 5.3 } };
