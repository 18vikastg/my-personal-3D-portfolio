// A few letters for what is in these files and folders of public/. They change when it does.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import process from "node:process";

export function drawn(...names) {
  const hash = createHash("sha256");
  const add = (path) => {
    if (!existsSync(path)) return;
    if (statSync(path).isDirectory()) for (const name of readdirSync(path).sort()) add(`${path}/${name}`);
    else hash.update(path).update(readFileSync(path));
  };
  for (const name of names) add(`public/${name}`);
  return hash.digest("hex").slice(0, 8);
}

/** Browsers keep the pictures and films of the stops for a week, so they are asked for with this at the end (see src/ui/loop.js). */
export const stamp = () => { process.env.VITE_DRAWN = drawn("stills", "loops"); };
