/**
 * Every place the ride stops at, in order. The words for each one are in
 * story.js under the same id; the view from it is in camera.js.
 */
export const ROUTE = ["top", "home", "phones", "school", "pu", "college", "year1", "year2", "year3", "year4", "degree", "work", "reels", "plant", "batch", "award", "films", "film", "next"];
/** A stop's number on the ride: STOP.home is 1. In between, the ride is on its way. */
export const STOP = Object.fromEntries(ROUTE.map((id, i) => [id, i]));
/** After these the ride goes on somewhere else, so nothing carries over from one to the next. */
export const CUT = new Set(["top", "school", "pu", "film"]);
/** The way to these takes longer than usual: in seconds when the bus drives by itself, and in screens of extra scrolling. */
export const WAY = {
  home: [6.5, 0], pu: [8.5, 0.9], college: [5, 0.2],
  year1: [6, 0.4], year2: [4.8, 0.15], year3: [4.8, 0.15], year4: [4.8, 0.15], degree: [5, 0.2],
  work: [5.5, 0.3], reels: [10.5, 1], plant: [4.6, 0.2], next: [5, 0.2],
};
