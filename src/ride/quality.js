/** Where there is no graphics chip the processor draws the pictures, and far too slowly for a ride. */
const NO_CHIP = /swiftshader|llvmpipe|softpipe|basic render|software/i;

/** How much of the world a device gets. "off" shows films or paintings of the stops instead. */
export function detectQuality() {
  const q = new URLSearchParams(location.search).get("q");
  if (["off", "low", "medium", "high"].includes(q)) return q;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "off";
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!gl) return "off";
    // Chrome and Safari keep the name of the graphics chip behind an extension
    let chip = gl.getParameter(gl.RENDERER);
    const more = chip === "WebKit WebGL" && gl.getExtension("WEBGL_debug_renderer_info");
    if (more) chip = gl.getParameter(more.UNMASKED_RENDERER_WEBGL);
    if (NO_CHIP.test(chip)) return "off";
  } catch {
    return "off";
  }
  const touch = matchMedia("(pointer: coarse)").matches;
  // iPhones and iPads don't say how much memory they have and round their cores down to 4,
  // which would make every one of them look like a slow phone
  if (touch && !("deviceMemory" in navigator) && /iPhone|iPad|Macintosh/.test(navigator.userAgent)) return "medium";
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  if (mem <= 2 || cores <= 2) return "off";
  if (touch) return mem <= 3 || cores <= 4 ? "low" : "medium";
  return mem < 4 || cores < 4 ? "medium" : "high";
}

/** `lcd` is how many frames each picture on the phone's screen stays up, `fine` how far back trees keep all their leaves, and `film` whether the big screens play or stand still. */
export const TIERS = {
  high: { dpr: 1.75, shadow: 2048, print: true, samples: 4, rain: 900, lcd: 1, fine: 1.6, film: true },
  medium: { dpr: 1.5, shadow: 1024, print: true, samples: 2, rain: 450, lcd: 2, fine: 1, film: true },
  low: { dpr: 1.15, shadow: 0, print: false, samples: 0, rain: 220, lcd: 3, fine: 0.7, film: false },
};
