import { useEffect, useRef } from "react";
import { me, start } from "../story";

/* Capitals of the sign painter's face, in tenths of their height: how wide they are */
const WIDE = { I: 2.9, J: 4.2, L: 5.1, C: 5.3, F: 5.3, E: 5.5, S: 5.5, Z: 5.5, T: 5.7, M: 8.1, W: 8.7, " ": 2, ".": 2.5, "-": 3.7 };
const SHEET = { w: 230, h: 46 };

const length = (line) => [...line.toUpperCase()].reduce((sum, c) => sum + (WIDE[c] ?? 6.2), 0) / 10;

/** A name of any length, as large as the tin has room for: how high the letters are, and how far they are pulled apart or pushed together. */
function fit(line, most, rows) {
  const long = length(line);
  let size = most / rows, stretch = Math.min(125, Math.max(75, (100 * SHEET.w * 0.93) / (long * size)));
  const wide = (long * size * stretch) / 100;
  if (wide > SHEET.w * 0.93) size *= (SHEET.w * 0.93) / wide;
  return { size, stretch, wide: (long * size * stretch) / 100 };
}
/** Long names go on two lines, cut where both come out about the same. */
function cut(name) {
  if (name.length < 14 || !name.includes(" ")) return [name];
  const at = [...name.matchAll(/ /g)].map((m) => m.index).sort((a, b) => Math.abs(a - name.length / 2) - Math.abs(b - name.length / 2))[0];
  return [name.slice(0, at), name.slice(at + 1)];
}

/** The name in the letters of a sign painter: a shadow as deep as a hand, a cream line, and gold. */
function Name({ children }) {
  const lines = cut(children.toUpperCase());
  return (
    <svg viewBox={`0 0 ${SHEET.w} ${SHEET.h}`} aria-hidden="true">
      <defs>
        <linearGradient id="painted-gold" x1="0" x2="0" y1="0" y2="1">
          <stop offset=".12" stopColor="#ffe977" /><stop offset=".52" stopColor="#ffc926" /><stop offset=".52" stopColor="#ffb71a" /><stop offset=".86" stopColor="#ff8f12" />
        </linearGradient>
        <g id="painted-name" textAnchor="middle">
          {lines.map((line, i) => {
            const { size, stretch, wide } = fit(line, 54, lines.length), step = SHEET.h / lines.length;
            return <text key={line} x={SHEET.w / 2 - 1.5} y={step * (i + 0.5) + size * 0.34} textLength={wide} lengthAdjust="spacingAndGlyphs" style={{ fontSize: `${size}px`, fontStretch: `${stretch}%` }}>{line}</text>;
          })}
        </g>
      </defs>
      {[4.2, 3.6, 3, 2.4, 1.8, 1.2].map((d) => <use key={d} href="#painted-name" x={d} y={d} className="deep" />)}
      <use href="#painted-name" className="rim" />
      <use href="#painted-name" fill="url(#painted-gold)" />
    </svg>
  );
}

/** A brass horn with a rubber bulb, the way buses used to have them. */
const Bulb = () => (
  <svg className="bulb" viewBox="0 0 43 28" aria-hidden="true">
    <ellipse cx="8" cy="14" rx="8" ry="7" />
    <path d="M14 12.4h9c7.5 0 12.5-4 16-11v25.2c-3.5-7-8.5-11-16-11h-9z" />
    <ellipse cx="39.4" cy="14" rx="3.2" ry="12.7" />
  </svg>
);

/** The matrix that takes a box of w by h to four corners: top left, top right, bottom right, bottom left. */
function onto(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const ax = x1 - x2, ay = y1 - y2, bx = x3 - x2, by = y3 - y2, cx = x0 - x1 + x2 - x3, cy = y0 - y1 + y2 - y3, d = ax * by - bx * ay;
  const g = (cx * by - bx * cy) / d, k = (ax * cy - cx * ay) / d;
  const m = [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map((v) => v.toFixed(6)).join()})`;
}

/**
 * The first screen: the back of the bus. The words are an ordinary part of the
 * page, laid out where the painted bus is. While the 3D runs it says with every
 * picture where the back of the bus has gone, and the words go with it.
 */
export default function Back({ state, live, on, company, onHorn }) {
  const [first, ...rest] = start.go.split(" ");
  const box = useRef(null);
  useEffect(() => {
    const st = state.current;
    st.glue = (corners, clear = 1) => {
      const el = box.current, { style } = el;
      style.visibility = corners && clear > 0.02 ? "" : "hidden";
      if (!corners) return;
      const x = el.offsetLeft, y = el.offsetTop;
      style.transform = onto(el.offsetWidth, el.offsetHeight, corners.map(([a, b]) => [a - x, b - y]));
      style.opacity = clear;
    };
    return () => { st.glue = null; };
  }, [state]);
  useEffect(() => { if (!live) box.current.removeAttribute("style"); }, [live]);

  return (
    <div ref={box} className={live || on ? "back" : "back gone"}>
      {company && <p className="led"><span style={{ fontSize: `${Math.min(2.2, 9.6 / length(company)).toFixed(2)}em` }}><span className="sr">This bus is going to </span>{company}</span></p>}
      <h1><span className="sr">{me.name}</span><Name>{me.name}</Name></h1>
      <div className="tin">
        <p className="lead">{start.lead}</p>
        <p className="job">{start.job}</p>
      </div>
      <div className="signs">
        <a className="horn" href="#home" onClick={onHorn}>{first} <Bulb /> {rest.join(" ")}</a>
        <a className="paper" href={me.resume}>Résumé</a>
      </div>
    </div>
  );
}
