// Films the bus arriving at every stop, and what goes on there: for devices that
// can't draw the 3D world themselves. Wide and upright, like the stills.
//   npm run loops              all of them
//   npm run loops home film    only these stops
//   npm run loops pass         only the bus that lets you pass, on the way from the first screen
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

/** Makes a small film of the pictures it gets. If it is `long` seconds and goes round, its end runs into the beginning of that part. */
function encode(file, long) {
  const from = count(arrive), over = count(blend);
  const ffmpeg = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", `${FPS}`, "-i", "-",
    "-filter_complex", long ? `[0]split[a][b];[b]trim=start_frame=${from}:end_frame=${from + over},setpts=PTS-STARTPTS[head];[a][head]xfade=transition=fade:duration=${blend}:offset=${long - blend},format=yuv420p[v]` : "[0]format=yuv420p[v]",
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

/** The bus lets you pass: the first screen itself with the words on it, up to where the film of the first stop begins. */
async function pass(shape, page) {
  const { w, up } = START[shape], [width, height] = START_SIZES[shape], way = WAY[ROUTE[1]][0], shots = [];
  await page.goto(`${site}?hold&q=high`);
  await page.waitForFunction(() => window.ride, null, { timeout: 120000 });
  // another height for the page makes it measure again where the bus has to be
  await page.addStyleTag({ content: `:root { --m: ${width / w}px; --road: ${(up * width) / w}px; } main { padding-bottom: 1px; } .bar, .route, .stop:not(#top) { visibility: hidden; } .scene canvas { opacity: 1; transition: none; } .bulb * { animation: none !important; }` });
  await page.evaluate(async () => { window.leanAt = (await import("/src/ui/scroll.js")).leanAt; await document.fonts.ready; await new Promise((ok) => setTimeout(ok, 300)); });
  for (let i = 0; i < count(way - arrive); i++) {
    await page.evaluate(([beat, dt]) => { Object.assign(window.ride.state, { beat, snap: true, clean: true, lean: window.leanAt(beat) }, dt ? {} : { horn: 1 }); window.ride.frame(dt); }, [pace(i / FPS / way), i ? 1 / FPS : 0]);
    shots.push(await page.screenshot({ type: "jpeg", quality: 92 }));
  }
  const out = encode(`public/loops/pass-${shape}.mp4`);
  for (const jpg of shots) await out.add(jpg);
  await out.end();
}

await mkdir("public/loops", { recursive: true });
const jobs = Object.keys(SIZES).flatMap((shape) => ids.map((id) => [id, shape]));
if (!only.length || only.includes("pass")) jobs.push(...Object.keys(SIZES).map((shape) => ["pass", shape]));
// a browser draws one picture after the other, so take a few of them
await Promise.all(Array.from({ length: Math.min(4, Math.max(1, cpus().length - 1)) }, async () => {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (let job; (job = jobs.shift());) {
    const [id, shape] = job, [width, height] = (id === "top" || id === "pass" ? START_SIZES : SIZES)[shape], page = await browser.newPage({ viewport: { width, height } });
    if (id === "pass") await pass(shape, page);
    else {
      await page.goto(`${site}tools/shot.html?q=high`);
      await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
      await film(...job, page);
    }
    await page.close();
    console.log(job.join(" "));
  }
  await browser.close();
}));
await server.close();
