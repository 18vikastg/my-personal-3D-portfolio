import { useEffect, useMemo, useRef, useState } from "react";
import { reelRide } from "./drive";

/**
 * The ride without the page. Any tap or key starts it again.
 * ?reel=1 fills the window, ?reel=9:16 keeps that shape in the middle of it, and
 * &long=1 takes its time.
 */
export default function Reel({ state, live, shape, onTap, children }) {
  const [time, setTime] = useState(0);
  const again = useRef(null);
  const ride = useMemo(() => reelRide(new URLSearchParams(location.search).has("long") ? "long" : "short"), []);
  useEffect(() => {
    const st = state.current;
    st.reel = true;
    st.lean = 0;
    const at = (t) => {
      st.beat = ride.beat(t);
      const step = ride.fix(t);
      if (step !== (st.fix?.step || 0)) st.fix = step ? { step } : null;
      const horns = ride.horns(t);
      if (horns > (st.horns || 0)) st.horn = 1;
      st.horns = horns;
      setTime(t);
    };
    if (new URLSearchParams(location.search).has("hold")) { window.reelAt = at; return; }
    if (!live) return;
    let raf, start = performance.now() + 500;
    const run = (now) => { raf = requestAnimationFrame(run); at(Math.min(ride.end, Math.max(0, (now - start) / 1000))); };
    raf = requestAnimationFrame(run);
    again.current = () => { start = performance.now(); at(0); onTap(); };
    addEventListener("keydown", again.current);
    return () => { cancelAnimationFrame(raf); removeEventListener("keydown", again.current); };
  }, [live, onTap, ride, state]);
  const line = ride.line(time);
  const [w, h] = /^\d+:\d+$/.test(shape) ? shape.split(":").map(Number) : [];
  return (
    <div className="stage" onClick={() => again.current?.()}>
      <div className="reel" style={w && h ? { width: `min(100vw, ${(100 * w) / h}vh)`, height: `min(100vh, ${(100 * h) / w}vw)` } : undefined}>
        {children}
        {line && (
          <div className="caption" style={{ opacity: line.k, transform: `translateY(${(1 - line.k) * 24}px)` }}>
            <p className="big">{line.words[0]}</p>
            <p className="small">{line.words[1]}</p>
          </div>
        )}
      </div>
    </div>
  );
}
