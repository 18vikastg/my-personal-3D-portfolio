import { useEffect, useRef, useState } from "react";
import { shops } from "../story";
import { quiet } from "./calm";

/** In seconds: the longest a film stays on the screen, and how long a shop without one does. */
const FILM = 8.4, PICTURE = 5;

/**
 * The big screen at the shops, with one project after the other on it, and a
 * signboard for each. Pointing at a signboard puts its film on, a tap goes in.
 *   near    the visitor is on the way: time to get the films
 *   inside  the id of the shop the visitor has gone into, if any
 *   onShow  hears which shop is on, so that the bus can go along
 */
export default function Shops({ near, inside, onShow, onOpen }) {
  const [{ at, was }, set] = useState({ at: 0, was: 0 });
  const [seen, setSeen] = useState(false), [paused, setPaused] = useState(false), [refused, setRefused] = useState(false);
  const screen = useRef(null), film = useRef(null), bar = useRef(null), held = useRef(false), aim = useRef(0);
  const shop = shops[at], on = near && seen && !paused && !inside, timed = on && (refused || !shop.video);
  const show = (i) => set((s) => (i === s.at ? s : { at: i, was: s.at }));

  useEffect(() => { if (quiet()) setPaused(true); }, []);
  useEffect(() => {
    const eye = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.6 });
    eye.observe(screen.current);
    return () => eye.disconnect();
  }, []);
  // whoever goes into a shop finds it on the screen when they come out
  useEffect(() => { const i = shops.findIndex((s) => s.id === inside); if (i >= 0) show(i); }, [inside]);
  useEffect(() => { onShow(at); if (seen && film.current) film.current.currentTime = 0; }, [at, seen, onShow]);
  useEffect(() => {
    const v = film.current;
    if (!v || !on) return;
    v.play().then(() => setRefused(false), (e) => { if (e.name === "NotAllowedError") setRefused(true); });
    return () => v.pause();
  }, [on, at]);

  /** On to the next one. The last stays, and so does the one somebody points at. */
  const next = () => {
    if (!held.current && at < shops.length - 1) show(at + 1);
    else if (film.current) { film.current.currentTime = 0; film.current.play().catch(() => {}); }
  };
  useEffect(() => {
    if (!timed) return;
    const id = setTimeout(next, PICTURE * 1000);
    return () => clearTimeout(id);
  });
  const onTime = (e) => {
    const { currentTime, duration } = e.currentTarget, k = currentTime / Math.min(duration || FILM, FILM);
    if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, k)})`;
    if (k >= 1) next();
  };

  // only a mouse that really moves points at something: the page also slides past under it
  const point = (e, i) => {
    if (e.pointerType === "mouse" && (e.movementX || e.movementY) && !aim.current) aim.current = setTimeout(() => { held.current = true; show(i); }, 120);
  };
  const leave = () => { clearTimeout(aim.current); aim.current = 0; held.current = false; };

  return (
    <>
      <div className="screen" ref={screen}>
        <button className="film" onClick={() => onOpen(shop.id)}>
          <span className="reel-in" aria-hidden="true">
            {near ? shops.map((s, i) => {
              if (i !== at && i !== was && i !== at + 1) return null;
              const look = i === at ? "on" : i === was ? "was" : "next";
              if (s.video) return <video key={s.id} ref={i === at ? film : null} className={look} src={s.video[0]} poster={s.video[1]} preload={paused || i === was ? "none" : "auto"} muted playsInline onTimeUpdate={i === at ? onTime : undefined} onEnded={i === at ? next : undefined} />;
              return s.image ? <img key={s.id} className={look} src={s.image} alt="" /> : <b key={s.id} className={look} style={{ background: s.paint }}>{s.title}</b>;
            }) : (shop.video || shop.image) && <img className="on" src={shop.video ? shop.video[1] : shop.image} alt="" loading="lazy" />}
          </span>
          <span className="name" style={{ "--paint": shop.paint }}><b>{shop.title}</b><u>Go in</u><span>{shop.line}</span></span>
        </button>
        <button className="pause" onClick={() => setPaused(!paused)} aria-label={paused ? "Play the films" : "Pause the films"}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d={paused ? "M6 3.5v13l11-6.5z" : "M5 4h3.6v12H5zM11.4 4H15v12h-3.6z"} /></svg>
        </button>
      </div>
      <ul className="shops">
        {shops.map((s, i) => (
          <li key={s.id}>
            <button className={i === at ? "on" : undefined} style={{ background: s.paint }} onClick={() => onOpen(s.id)}
              onPointerMove={(e) => point(e, i)} onPointerLeave={leave} onBlur={leave}
              onFocus={(e) => { if (e.target.matches(":focus-visible")) { held.current = true; show(i); } }}>
              {i === at && <i key={s.id} ref={bar} />}
              <span>{s.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
