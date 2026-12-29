// Films the bus arriving at every stop, and what goes on there: for devices that
// can't draw the 3D world themselves. Wide and upright, like the stills.
//   npm run loops              all of them
//   npm run loops home film    only these stops
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { cpus } from "node:os";
import { createServer } from "vite";
import { ROUTE, WAY } from "../src/ride/route.js";
import { LOOP, START } from "../src/ui/loop.js";

const { chromium } = await import("playwright").catch(() => {
  console.error("This draws in a real browser. Get one first:\n  npm install --no-save playwright && npx playwright install chromium");
  process.exit(1);
});
const FPS = 24, SIZES = { tall: [576, 1152], wide: [1152, 648] };
/** The first screen has pictures of its own shape. */
const START_SIZES = Object.fromEntries(Object.entries({ tall: 576, wide: 1280 }).map(([shape, w]) => [shape, [w, Math.round((w * START[shape].h) / START[shape].w / 2) * 2]]));
/** Once round, in seconds: 4, but the country that the first bus drives through is the same again after 7. */
const ROUND = { top: 7 };
/** Where a film in the world is what you came for: there it goes on for all of it, up to 20 seconds. */
const WHOLE = new Set(["reels", "film"]);
const { arrive, blend } = LOOP, count = (sec) => Math.round(sec * FPS);

// changes in the code while it draws would start the pages again
const server = await createServer({ server: { port: 5198, hmr: false, watch: null }, logLevel: "error" });
await server.listen();
const site = server.resolvedUrls.local[0];
const { pace } = await server.ssrLoadModule("/src/ui/goTo.js");
const only = process.argv.slice(2), ids = ROUTE.filter((id) => !only.length || only.includes(id));

/** Makes a small film of the pictures it gets, `long` in seconds, whose end runs into the part that goes round. */
function encode(file, long) {
  const from = count(arrive), over = count(blend);
  const ffmpeg = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", `${FPS}`, "-i", "-",
    "-filter_complex", `[0]split[a][b];[b]trim=start_frame=${from}:end_frame=${from + over},setpts=PTS-STARTPTS[head];[a][head]xfade=transition=fade:duration=${blend}:offset=${long - blend},format=yuv420p[v]`,
    "-map", "[v]", "-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-crf", "32", "-profile:v", "main", "-force_key_frames", `${arrive + blend}`, "-movflags", "+faststart", file], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((ok, no) => { ffmpeg.on("error", no); ffmpeg.on("close", (code) => (code ? no(new Error(`ffmpeg stopped with ${code}`)) : ok())); });
  return { add: (jpg) => new Promise((ok) => { ffmpeg.stdin.write(jpg, ok); }), end: () => { ffmpeg.stdin.end(); return done; } };
}

async function film(id, shape, page) {
  const beat = ROUTE.indexOf(id), way = WAY[id]?.[0] || 3.1, shots = [];
  if (!beat) await page.evaluate(([w, up]) => window.blank(innerWidth / w, up), [START[shape].w, START[shape].up]);
  const draw = async (at) => shots.push(Buffer.from((await page.evaluate(([b, dt]) => window.roll(b, dt), [at, 1 / FPS])).split(",")[1], "base64"));
  // the first picture is thrown away: the screens in the world are still dark in it
  for (let i = -1; i < count(arrive); i++) await draw(beat ? beat - 1 + pace(1 - (arrive - Math.max(0, i) / FPS) / way) : 0);
  shots.shift();
  const whole = WHOLE.has(id) && (await page.evaluate(() => window.running())), stay = Math.min(20, whole || ROUND[id] || 4) + blend;
  for (let i = 0; i < count(stay); i++) await draw(beat);
  const out = encode(`public/loops/${id}-${shape}.mp4`, shots.length / FPS);
  for (const jpg of shots) await out.add(jpg);
  await out.end();
}

await mkdir("public/loops", { recursive: true });
const jobs = Object.keys(SIZES).flatMap((shape) => ids.map((id) => [id, shape]));
// a browser draws one picture after the other, so take a few of them
await Promise.all(Array.from({ length: Math.min(4, Math.max(1, cpus().length - 1)) }, async () => {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (let job; (job = jobs.shift());) {
    const [id, shape] = job, [width, height] = id === "top" ? START_SIZES[shape] : SIZES[shape], page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${site}tools/shot.html?q=high`);
    await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
    await film(...job, page);
    await page.close();
    console.log(job.join(" "));
  }
  await browser.close();
}));
await server.close();
