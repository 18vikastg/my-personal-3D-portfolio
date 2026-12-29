import { useCallback, useEffect, useRef, useState } from "react";
import { ROUTE } from "../ride/route";
import { LOOP, drawn } from "./loop";

/** Upright screens get a picture of their own. At the start, where the back of the bus is in both, only narrow ones need it. */
const upright = (id) => matchMedia(`(max-aspect-ratio: ${id === "top" ? "4/5" : "1/1"})`).matches;

/**
 * The bus lets you pass: on top of the film of the first screen, one with the
 * same bus in the same place, that has the words on it and drives off with
 * them. goTo starts it with state.leave, which says when to move the page on
 * (true), or that somebody took over (false).
 */
function Pass({ state, on, under, onReady }) {
  const film = useRef(null);
  const [rolling, setRolling] = useState(false);
  const show = useCallback((yes) => { document.documentElement.classList.toggle("leaving", yes); setRolling(yes); }, []);
  // back at the start, the bus is in front of you again
  useEffect(() => { if (on) show(false); }, [on, show]);
  useEffect(() => {
    const st = state.current;
    let busy = false;
    st.leave = (signal) => new Promise((go) => {
      const v = film.current;
      // it isn't here yet, or somebody is in a hurry
      if (busy || v.readyState < 3) { go(true); return; }
      busy = true;
      v.currentTime = 0;
      v.play().then(() => {
        show(true);
        setTimeout(() => under.current?.pause(), 400);
        // the page sets off a little before the end, so that the village is there when this is over
        setTimeout(() => go(!signal.aborted), (v.duration - 0.5) * 1000);
      }, () => { busy = false; go(true); });
      let stay = false;
      signal.addEventListener("abort", () => { stay = v.currentTime < v.duration - 0.6; go(false); });
      v.onended = () => { busy = false; if (stay) { show(false); under.current?.play(); } };
    });
    return () => { st.leave = null; show(false); };
  }, [state, under, show]);
  return <video ref={film} className={rolling ? "on" : undefined} src={drawn(`loops/pass-${upright("top") ? "tall" : "wide"}.mp4`)} preload="auto" muted playsInline onCanPlayThrough={onReady} onError={onReady} />;
}

/** One stop: painted, and `moving` where that is wanted. `as` is what it is at the moment: "on", the one that "was", or the "next". */
function Picture({ id, as, moving, state, onReady }) {
  const film = useRef(null);
  const [painted, setPainted] = useState(!moving), [asked, setAsked] = useState(false), [rolling, setRolling] = useState(false), [loaded, setLoaded] = useState(false);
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
    <div className={`still ${as}`} data-of={id} style={painted ? { "--w": `url(${drawn(`stills/${id}-wide.webp`)})`, "--t": `url(${drawn(`stills/${id}-tall.webp`)})` } : undefined}>
      {moving && asked && (
        <video ref={film} className={rolling ? "on" : undefined} src={drawn(`loops/${id}-${upright(id) ? "tall" : "wide"}.mp4`)} preload="auto" muted playsInline
          onPlaying={(e) => { if (!rolling && painted) round(e.currentTarget); setRolling(true); }} onCanPlayThrough={() => { setLoaded(true); if (id !== "top") onReady(); }}
          onEnded={(e) => { round(e.currentTarget); e.currentTarget.play().catch(() => {}); }} onError={() => setPainted(true)} />
      )}
      {id === "top" && loaded && <Pass state={state} on={on} under={film} onReady={onReady} />}
    </div>
  );
}

/**
 * What stands in for the 3D world: a painted picture of every stop. A device that
 * can't draw the world, but can play a film, gets one of the bus arriving there.
 */
export default function Pictures({ state, beat, live, moving }) {
  const [{ now, before }, set] = useState({ now: beat, before: null }), [ready, setReady] = useState(null);
  if (!live && now !== beat) set({ now: beat, before: now });
  useEffect(() => {
    if (before === null) return;
    const t = setTimeout(() => set((s) => ({ ...s, before: null })), 1800);
    return () => clearTimeout(t);
  }, [now, before]);
  const next = moving && ready === now && now + 1 !== before ? now + 1 : null;
  return [[before, "was"], [now, "on"], [next, "next"]].map(([b, as]) => b !== null && ROUTE[b] && (
    <Picture key={b} id={ROUTE[b]} as={as} moving={moving} state={state} onReady={() => { if (as === "on") setReady(b); }} />
  ));
}
