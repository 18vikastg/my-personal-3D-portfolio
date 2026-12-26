import { useEffect, useState } from "react";
import { captions } from "../story";
import { REEL_END, reelBeat } from "./drive";

/** The ride without the page. Any tap or key starts it again. */
export default function Reel({ state, live }) {
  const [time, setTime] = useState(0);
  useEffect(() => {
    const st = state.current;
    st.reel = true;
    st.lean = 0;
    const at = (t) => { st.beat = reelBeat(t); setTime(t); };
    if (new URLSearchParams(location.search).has("hold")) { window.reelAt = at; return; }
    if (!live) return;
    let raf, start = performance.now() + 500;
    const run = (now) => { raf = requestAnimationFrame(run); at(Math.min(REEL_END, Math.max(0, (now - start) / 1000))); };
    raf = requestAnimationFrame(run);
    const again = () => { start = performance.now(); };
    addEventListener("pointerdown", again);
    addEventListener("keydown", again);
    return () => { cancelAnimationFrame(raf); removeEventListener("pointerdown", again); removeEventListener("keydown", again); };
  }, [live, state]);
  const line = captions.find(([a, b]) => time >= a && time <= b);
  const k = line ? Math.min(1, (time - line[0]) / 0.35, line[1] === REEL_END ? 1 : (line[1] - time) / 0.3) : 0;
  return (
    <div className="reel">
      {line && (
        <div style={{ opacity: k, transform: `translateY(${(1 - k) * 24}px)` }}>
          <p className="big">{line[2]}</p>
          <p className="small">{line[3]}</p>
        </div>
      )}
    </div>
  );
}
