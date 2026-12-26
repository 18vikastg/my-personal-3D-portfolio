import { ROUTE, STOP } from "../ride/route";
import { stops as told } from "../story";

/** The stops that have words, in the order of the road. `beat` is the place on it. */
export const stops = told.filter((s) => s.id in STOP).map((s) => ({ ...s, beat: STOP[s.id] })).sort((a, b) => a.beat - b.beat);
export const LAST = ROUTE.length - 1;

/** The same stops, in the parts of the route they belong to. */
export const chapters = stops.reduce((all, s) => {
  if (s.chapter || !all.length) all.push({ name: s.chapter || s.nav, stops: [] });
  all[all.length - 1].stops.push(s);
  return all;
}, []);

/** The stop the ride is at, or has just left. */
export const near = (beat) => stops.reduce((a, s) => (beat >= s.beat ? s : a), stops[0]);
