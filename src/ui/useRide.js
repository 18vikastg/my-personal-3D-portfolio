import { useEffect, useRef, useState } from "react";
import { stops } from "../story";

const LAST_BEAT = stops[stops.length - 1].beat;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Company name from ?to=, so a link can put a recruiter's own name on the bus. */
export function cleanCompany(v) {
  return (v || "").replace(/[^\p{L}\p{N} &.+'-]/gu, "").replace(/\s+/g, " ").slice(0, 22);
}

/** Ties the page's scroll to the ride and starts the 3D once the words are on screen. */
export function useRide({ reel, onShop, onSignal }) {
  const canvas = useRef(null);
  const ride = useRef(null);
  const state = useRef({ beat: 0, lean: 1, company: "", signed: null, fix: null });
  const [mode, setMode] = useState("still"); // still | live
  const [beat, setBeat] = useState(0);
  const calls = useRef({});
  useEffect(() => { calls.current = { onShop, onSignal }; });

  useEffect(() => {
    const st = state.current;
    let dead = false, marks = [], tick = 0;
    st.dead = false;

    const read = () => {
      if (!marks.length || reel) return;
      const y = scrollY + innerHeight / 2;
      let b = 0;
      if (y >= marks[marks.length - 1][1]) b = LAST_BEAT;
      else for (let i = 0; i < marks.length - 1; i++) {
        const [b0, y0] = marks[i], [b1, y1] = marks[i + 1];
        if (y >= y0 && y < y1) {
          const f = (y - y0) / (y1 - y0);
          // linger at each stop, drive in between. The way into the phone is one long even move.
          const linger = f * 0.3 + f * f * f * (f * (f * 6 - 15) + 10) * 0.7;
          b = b0 + (b1 - b0) * (b0 === 0 ? f * 0.8 + linger * 0.2 : linger);
        }
      }
      st.want = b;
      if (st.running) st.beat = b;
      const off = Math.abs(b - Math.round(b));
      st.lean = 1 - 0.75 * clamp((off - 0.12) / 0.3, 0, 1);
      setBeat(Math.round(b));
      document.documentElement.style.setProperty("--ride", (b / LAST_BEAT).toFixed(4));
    };
    const measure = () => {
      marks = [...document.querySelectorAll("[data-beat]")].map((el) => {
        const r = el.getBoundingClientRect(), b = Number(el.dataset.beat);
        // the ride starts with the first pixel of scroll
        return [b, b === 0 ? innerHeight / 2 : r.top + scrollY + r.height / 2];
      });
      read();
    };
    const onScroll = () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; read(); }); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener("scroll", onScroll, { passive: true });

    const boot = async () => {
      const { detectQuality } = await import("../ride/quality");
      const q = detectQuality();
      if (q === "off" || dead) return;
      try {
        const { startRide } = await import("../ride/engine");
        if (dead || !canvas.current) return;
        st.want ??= 0;
        // ?hold stops the clock, so that a script can draw the ride frame by frame
        st.hold = new URLSearchParams(location.search).has("hold");
        const r = await startRide(canvas.current, st, q, {
          onFail: () => { st.running = false; setMode("still"); },
          onShop: (id) => calls.current.onShop?.(id),
          onSignal: () => calls.current.onSignal?.(),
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
