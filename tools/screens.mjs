// Puts the films of your shops side by side on one sheet, which plays on the big
// screens above the street. One film costs a phone far less than seven.
// Needs ffmpeg. Run it again whenever a film in src/story.js changes:
//   npm run screens
import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { shops } from "../src/story.js";

const COLS = 3, SECONDS = 8, FPS = 24;
const SHEETS = [["street-small", 320, 180, 28], ["street", 480, 270, 27]];

const run = (cmd, args) => {
  try { return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 26 }); }
  catch (e) { console.error(e.code === "ENOENT" ? `${cmd} is missing. Install ffmpeg first: https://ffmpeg.org/download.html` : `${cmd} stopped.`); process.exit(1); }
};
const file = (path) => `public${path}`;

const shown = shops.slice(0, 7).filter((s) => s.video || s.image);
const rows = Math.ceil(shown.length / COLS);
const inputs = shown.flatMap((s) => (s.video ? ["-i", file(s.video[0])] : ["-loop", "1", "-t", String(SECONDS), "-i", file(s.image)]));
// every film is played a little faster or slower, so that all of them start again together
const pace = shown.map((s) => (s.video ? SECONDS / Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file(s.video[0])])) : 1));

const sheet = (w, h) => {
  const cells = shown.map((_, i) => `[${i}:v]setpts=PTS*${pace[i].toFixed(5)},fps=${FPS},scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h},setsar=1,format=yuv420p[c${i}]`);
  const place = shown.map((_, i) => `${(i % COLS) * w}_${Math.floor(i / COLS) * h}`).join("|");
  const bed = `color=black:s=${COLS * w}x${rows * h}:r=${FPS}:d=${SECONDS}[bed]`;
  return [...cells, bed, `${shown.map((_, i) => `[c${i}]`).join("")}xstack=inputs=${shown.length}:layout=${place}:fill=black[all]`, `[bed][all]overlay=0:0:shortest=1,format=yuv420p[out]`].join(";");
};
for (const [name, w, h, crf] of SHEETS) {
  run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", sheet(w, h), "-map", "[out]", "-an", "-t", String(SECONDS),
    "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-profile:v", "high", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
    "-g", String(FPS * 2), "-movflags", "+faststart", file(`/film/${name}.mp4`)]);
}

// The same sheet as one picture, for phones that get no film, and until the film is there
const [, w, h] = SHEETS[1];
const stills = shown.flatMap((s) => ["-i", file(s.video ? s.video[1] : s.image)]);
const cells = shown.map((_, i) => `[${i}:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1,format=rgb24[c${i}]`);
run("ffmpeg", ["-v", "error", "-y", ...stills, "-filter_complex", [...cells, `color=black:s=${COLS * w}x${rows * h}:d=1:r=1,format=rgb24[bed]`, ...shown.map((_, i) => `[${i ? `b${i}` : "bed"}][c${i}]overlay=${(i % COLS) * w}:${Math.floor(i / COLS) * h}[b${i + 1}]`)].join(";"),
  "-map", `[b${shown.length}]`, "-frames:v", "1", "-c:v", "libwebp", "-quality", "72", file("/film/street.webp")]);

// Which shop is on which part of the sheet
await writeFile("src/screens.json", JSON.stringify({ cols: COLS, rows, ids: shown.map((s) => s.id) }, null, 2) + "\n");
console.log(`${shown.length} films on one sheet: public/film/street.mp4, street-small.mp4 and street.webp`);
