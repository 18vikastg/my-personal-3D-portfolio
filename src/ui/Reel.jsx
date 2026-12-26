import { useEffect, useRef, useState } from "react";
import { captions } from "../story";
import { HORNS, REEL_END, REPAIR, reelBeat } from "./drive";

/**
 * The ride without the page. Any tap or key starts it again.
 * ?reel=1 fills the window, ?reel=9:16 keeps that shape in the middle of it.
 */
export default function Reel({ state, live, shape, onTap, children }) {
  const [time, setTime] = useState(0);
  const again = useRef(null);
  useEffect(() => {
    const st = state.current;
    st.reel = true;
    st.lean = 0;
    const at = (t) => {
      st.beat = reelBeat(t);
      const step = REPAIR.findLast(([from]) => t >= from)?.[1] || 0;
      if (step !== (st.fix?.step || 0)) st.fix = step ? { step } : null;
      st.horns = HORNS.filter((h) => t >= h).length;
      setTime(t);
    };
    if (new URLSearchParams(location.search).has("hold")) { window.reelAt = at; return; }
    if (!live) return;
    let raf, start = performance.now() + 500;
    const run = (now) => { raf = requestAnimationFrame(run); at(Math.min(REEL_END, Math.max(0, (now - start) / 1000))); };
    raf = requestAnimationFrame(run);
    again.current = () => { start = performance.now(); at(0); onTap(); };
    addEventListener("keydown", again.current);
    return () => { cancelAnimationFrame(raf); removeEventListener("keydown", again.current); };
  }, [live, onTap, state]);
  const line = captions.find(([a, b]) => time >= a && time <= b);
  const k = line ? Math.min(1, (time - line[0]) / 0.35, line[1] === REEL_END ? 1 : (line[1] - time) / 0.3) : 0;
  const [w, h] = /^\d+:\d+$/.test(shape) ? shape.split(":").map(Number) : [];
  return (
    <div className="stage" onClick={() => again.current?.()}>
      <div className="reel" style={w && h ? { width: `min(100vw, ${(100 * w) / h}vh)`, height: `min(100vh, ${(100 * h) / w}vw)` } : undefined}>
        {children}
        {line && (
          <div className="caption" style={{ opacity: k, transform: `translateY(${(1 - k) * 24}px)` }}>
            <p className="big">{line[2]}</p>
            <p className="small">{line[3]}</p>
          </div>
        )}
      </div>
    </div>
  );
}
