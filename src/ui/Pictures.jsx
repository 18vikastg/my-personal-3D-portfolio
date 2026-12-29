import { useEffect, useRef, useState } from "react";
import { ROUTE } from "../ride/route";
import { LOOP } from "./loop";

/** Upright screens get a picture of their own. At the start, where the back of the bus is in both, only narrow ones need it. */
const upright = (id) => matchMedia(`(max-aspect-ratio: ${id === "top" ? "4/5" : "1/1"})`).matches;

/** One stop: painted, and `moving` where that is wanted. `as` is what it is at the moment: "on", the one that "was", or the "next". */
function Picture({ id, as, moving, onReady }) {
  const film = useRef(null);
  const [painted, setPainted] = useState(!moving), [asked, setAsked] = useState(false), [rolling, setRolling] = useState(false);
  const on = as === "on";
  // whoever scrolls past quickly doesn't have to get the film
  useEffect(() => {
    if (!moving) return;
    const t = setTimeout(() => setAsked(true), 150);
    return () => clearTimeout(t);
  }, [moving]);
  // if it takes its time, the painted picture comes first
  useEffect(() => {
    if (!on || painted || rolling) return;
    const t = setTimeout(() => setPainted(true), 1000);
    return () => clearTimeout(t);
  }, [on, painted, rolling]);
  useEffect(() => {
    if (on) film.current?.play().catch(() => setPainted(true)); else film.current?.pause();
  }, [on, asked]);
  const round = (v) => { v.currentTime = LOOP.arrive + LOOP.blend; };
  return (
    <div className={`still ${as}`} data-of={id} style={painted ? { "--w": `url(/stills/${id}-wide.webp)`, "--t": `url(/stills/${id}-tall.webp)` } : undefined}>
      {moving && asked && (
        <video ref={film} className={rolling ? "on" : undefined} src={`/loops/${id}-${upright(id) ? "tall" : "wide"}.mp4`} preload="auto" muted playsInline
          onPlaying={(e) => { if (!rolling && painted) round(e.currentTarget); setRolling(true); }} onCanPlayThrough={onReady}
          onEnded={(e) => { round(e.currentTarget); e.currentTarget.play().catch(() => {}); }} onError={() => setPainted(true)} />
      )}
    </div>
  );
}

/**
 * What stands in for the 3D world: a painted picture of every stop. A device that
 * can't draw the world, but can play a film, gets one of the bus arriving there.
 */
export default function Pictures({ beat, live, moving }) {
  const [{ now, before }, set] = useState({ now: beat, before: null }), [ready, setReady] = useState(null);
  if (!live && now !== beat) set({ now: beat, before: now });
  useEffect(() => {
    if (before === null) return;
    const t = setTimeout(() => set((s) => ({ ...s, before: null })), 1800);
    return () => clearTimeout(t);
  }, [now, before]);
  const next = moving && ready === now && now + 1 !== before ? now + 1 : null;
  return [[before, "was"], [now, "on"], [next, "next"]].map(([b, as]) => b !== null && ROUTE[b] && (
    <Picture key={b} id={ROUTE[b]} as={as} moving={moving} onReady={() => { if (as === "on") setReady(b); }} />
  ));
}
