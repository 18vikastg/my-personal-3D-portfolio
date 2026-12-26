/** Somebody has asked for less movement. */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** No film starts by itself for them, nor for somebody who is saving data. */
export const quiet = () => calm() || Boolean(navigator.connection?.saveData);
