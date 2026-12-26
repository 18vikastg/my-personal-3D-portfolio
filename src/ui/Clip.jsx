import { useEffect, useRef, useState } from "react";
import { quiet } from "./calm";
import Pause from "./Pause";

/** A film next to the words about it. It runs while it is in view, without sound, until somebody stops it. */
export default function Clip({ of, src, poster }) {
  const film = useRef(null);
  const [seen, setSeen] = useState(false), [paused, setPaused] = useState(false);
  const on = seen && !paused;
  useEffect(() => {
    if (quiet()) setPaused(true);
    const eye = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.5 });
    eye.observe(film.current);
    return () => eye.disconnect();
  }, []);
  useEffect(() => {
    const v = film.current;
    if (!on) return;
    v.muted = true; // the page is written before it runs, and that leaves this out
    v.play().catch((e) => { if (e.name === "NotAllowedError") setPaused(true); });
    return () => v.pause();
  }, [on]);
  return (
    <div className="clip">
      <video ref={film} src={src} poster={poster} width="960" height="540" preload="none" muted loop playsInline aria-label={`Short film of ${of}`} />
      <Pause paused={paused} of={`the film of ${of}`} onClick={() => setPaused(!paused)} />
    </div>
  );
}
