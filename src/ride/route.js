/**
 * Every place the ride stops at, in order. The words for each one are in
 * story.js under the same id; the view from it is in camera.js.
 */
export const ROUTE = ["top", "home", "phones", "school", "college", "work", "reels", "plant", "batch", "award", "films", "film", "next"];
/** A stop's number on the ride: STOP.home is 1. In between, the ride is on its way. */
export const STOP = Object.fromEntries(ROUTE.map((id, i) => [id, i]));
