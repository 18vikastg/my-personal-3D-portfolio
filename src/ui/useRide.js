import { useEffect, useRef, useState } from "react";
import { WORDS } from "../ride/num";
import { quiet } from "./calm";
import { beatNow, leanAt, measure } from "./scroll";
import { LAST } from "./stops";

/** Company name from ?to=, so a link can put a recruiter's own name on the bus. */
export function cleanCompany(v) {
  return (v || "").replace(/[^\p{L}\p{N} &.+'-]/gu, "").replace(/\s+/g, " ").slice(0, 22);
}

/** Where on the screen the page wants the back of the bus: pixels for a metre, its middle, and the road under it. */
function backOnPage() {
  const el = document.querySelector(".back");
  if (!el) return undefined;
  const m = el.offsetWidth / WORDS.w;
  return { m, x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + WORDS.top * m };
}

/** Ties the page's scroll to the ride and starts the 3D once the words are on screen. */
export function useRide({ reel, onShop }) {
  const canvas = useRef(null);
  const ride = useRef(null);
  const state = useRef({ beat: 0, lean: 1, company: "", signed: null, fix: null });
  const [mode, setMode] = useState("still"); // painted pictures, then "live" 3D, or a "film" of every stop where that doesn't work
  const [beat, setBeat] = useState(0);
  const calls = useRef({});
  useEffect(() => { calls.current = { onShop }; });

  useEffect(() => {
    const st = state.current;
    let dead = false, tick = 0;
    st.dead = false;

    const read = () => {
      if (reel) return;
      const b = beatNow();
      st.want = b;
      if (st.running) st.beat = b;
      st.lean = leanAt(b);
      setBeat(Math.round(b));
      document.documentElement.style.setProperty("--ride", (b / LAST).toFixed(4));
    };
    const layout = () => { measure(); st.back = backOnPage(); read(); };
    const onScroll = () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; read(); }); };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(document.body);
    addEventListener("scroll", onScroll, { passive: true });

    const without = () => {
      const { pass } = st;
      st.running = false;
      st.pass = null;
      // whoever was on the way to a stop far away still gets there
      if (pass) { if (pass.k < 1) pass.behind(); pass.over(); }
      setMode(quiet() || reel ? "still" : "film");
    };
    const boot = async () => {
      const { detectQuality } = await import("../ride/quality");
      const q = detectQuality();
      if (dead) return;
      if (q === "off") { without(); return; }
      try {
        const { startRide } = await import("../ride/engine");
        if (dead || !canvas.current) return;
        st.want ??= 0;
        const asked = new URLSearchParams(location.search);
        // ?hold stops the clock, so that a script can draw the ride frame by frame
        st.hold = asked.has("hold");
        // whoever asks for ?q=high means it
        st.keep = asked.has("q");
        const r = await startRide(canvas.current, st, q, {
          onFail: without,
          onShop: (id) => calls.current.onShop?.(id),
        });
        if (!r) return;
        if (dead) { r.stop(); return; }
        ride.current = r;
        if (st.hold) window.ride = Object.assign(r, { state: st });
        st.running = true;
        if (!reel) st.beat = st.want;
        setMode("live");
      } catch (e) {
        console.warn("The 3D ride could not start, so the page shows pictures instead.", e);
        without();
      }
    };
    // give the first paint a head start
    const kick = () => setTimeout(boot, 60);
    if (document.readyState === "complete") kick();
    else addEventListener("load", kick, { once: true });

    return () => {
      dead = true;
      st.dead = true;
      ro.disconnect();
      removeEventListener("scroll", onScroll);
      removeEventListener("load", kick);
      ride.current?.stop();
    };
  }, [reel]);

  return { canvas, ride, state, mode, beat };
}
