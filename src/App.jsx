import { useCallback, useEffect, useMemo, useState } from "react";
import { horn, soundFrame, soundOn } from "./ride/sound";
import { me, reels, shops, signs, start, stops } from "./story";
import { cleanCompany, useRide } from "./ui/useRide";
import Batch from "./ui/Batch";
import Next from "./ui/Next";
import Reel from "./ui/Reel";
import Repair from "./ui/Repair";
import Shop from "./ui/Shop";

const out = { target: "_blank", rel: "noopener noreferrer" };
const LAST = stops[stops.length - 1].beat;
const route = stops.filter((s) => s.nav);

function goTo(id) {
  const el = document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (id === "top") scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
  else el?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  history.replaceState(null, "", id === "top" ? location.pathname + location.search : `#${id}`);
}
const jump = (id) => (e) => { e.preventDefault(); goTo(id); };

/** The network, getting better the further the bus goes. */
function Signal({ bars }) {
  return (
    <span className="signal" role="img" aria-label={bars ? `Signal: ${bars} of 5 bars` : "No signal"}>
      {[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= bars ? "on" : ""} />)}
    </span>
  );
}

function Links({ links }) {
  return <div className="row">{links.map(([label, url], i) => <a key={url} className={i ? "btn ghost" : "btn"} href={url} {...out}>{label}</a>)}</div>;
}

export default function App({ reel = "" }) {
  const [shopId, setShopId] = useState(null);
  const [company, setCompany] = useState("");
  const [sound, setSound] = useState(false);
  const [found, setFound] = useState(false);
  const { canvas, ride, state, mode, beat } = useRide({ reel, onShop: setShopId, onSignal: () => setFound(true) });
  const shop = useMemo(() => shops.find((s) => s.id === shopId) || null, [shopId]);

  useEffect(() => { setCompany(cleanCompany(new URLSearchParams(location.search).get("to"))); }, []);
  useEffect(() => { state.current.company = company; }, [company, state]);
  useEffect(() => {
    const id = location.hash.slice(1);
    if (stops.some((s) => s.id === id)) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
  }, []);

  const toot = useCallback(() => { horn(); state.current.horn = 1; }, [state]);
  const toggleSound = () => { soundOn(!sound); setSound(!sound); };
  const onReelTap = useCallback(() => {
    ride.current?.start();
    // ?reel=1&sound=1 has sound too, which browsers only allow after a tap
    if (new URLSearchParams(location.search).has("sound")) { soundOn(true); setSound(true); }
  }, [ride]);
  useEffect(() => {
    if (!sound) return;
    const id = setInterval(() => soundFrame(state.current), 60);
    return () => clearInterval(id);
  }, [sound, state]);
  useEffect(() => {
    const key = (e) => { if (e.key.toLowerCase() === "h" && !e.metaKey && !e.ctrlKey && !e.altKey && !/input|textarea/i.test(e.target.tagName)) toot(); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [toot]);

  const scene = (
    <div className={mode === "live" ? "scene live" : "scene"} aria-hidden="true">
      <div className="still" key={beat} style={{ "--w": `url(/stills/${beat}-wide.webp)`, "--t": `url(/stills/${beat}-tall.webp)` }} />
      <canvas ref={canvas} />
    </div>
  );
  if (reel) return <Reel state={state} live={mode === "live"} shape={reel} onTap={onReelTap}>{scene}</Reel>;

  const near = (list) => list.reduce((a, s) => (beat >= s.beat ? s : a), list[0]);
  const here = near(route), bars = beat === 0 ? Number(found) : near(stops).signal;
  const nextShop = () => setShopId(shops[(shops.findIndex((s) => s.id === shopId) + 1) % shops.length].id);

  const extras = {
    phone: <Repair onStep={(step) => { state.current.fix = step ? { step } : null; }} />,
    batch: <Batch onSign={(on) => { state.current.signed = on ? { t: 0 } : null; }} />,
    contact: <Next company={company} setCompany={setCompany} />,
    shops: (
      <ul className="shops">
        {shops.map((s) => <li key={s.id}><button onClick={() => setShopId(s.id)} style={{ background: s.paint }}><b>{s.title}</b><span>{s.line}</span></button></li>)}
      </ul>
    ),
    reels: (
      <ul className="reels">
        {reels.map(([title, note, url]) => <li key={url}><a href={url} {...out}>{title}</a><span>{note}</span></li>)}
      </ul>
    ),
  };

  return (
    <>
      <a className="skip" href="/facts">Skip the ride and read the facts</a>
      {scene}
      <header className="bar">
        <div className="who">
          <a className="plate" href="#top" onClick={jump("top")} aria-label={`${me.name}, back to the start`}>{me.plate}</a>
          <Signal bars={bars} />
        </div>
        <nav aria-label="Quick links">
          <button onClick={toggleSound} aria-pressed={sound} className="hide-s">{sound ? "Sound off" : "Sound on"}</button>
          <button onClick={toot} title="You can also press H">Horn</button>
          <a href="/facts" className="solid"><span className="hide-s">Just the facts</span><span className="only-s">Facts</span></a>
        </nav>
      </header>

      <main
        onPointerMove={(e) => ride.current?.hover(e.clientX, e.clientY)}
        onClick={(e) => { if (!e.target.closest(".board, .hero > *")) ride.current?.tap(e.clientX, e.clientY); }}
      >
        <section data-beat="0" id="top" className="stop hero">
          <div>
            <h1 className={me.name.length > 12 ? "long" : undefined}>{me.name}</h1>
            <p className="lead">{start.lead}</p>
            <p className="job">{start.job}</p>
            <div className="row">
              <a className="btn" href={`#${stops[1].id}`} onClick={jump(stops[1].id)}>{start.go}</a>
              <a className="btn ghost" href={me.resume}>Résumé</a>
            </div>
            {company && <p className="fornote">This bus is going to {company}.</p>}
          </div>
        </section>

        {stops.slice(1).map((s) => (
          <section key={s.id} data-beat={s.beat} id={s.id} className={`stop ${s.side || "left"}`}>
            <div className={`board ${s.board || ""}`}>
              {/* without the 3D, the road sign in the picture can't change, so the words do */}
              <h2>{s.toy === "contact" && company && mode !== "live" ? `${signs.next.name}: ${company}` : s.title}</h2>
              {s.text.map((p) => <p key={p}>{p}</p>)}
              {extras[s.toy || s.list]}
              {s.note && <p className="note">{s.note}</p>}
              {s.fine && <p className="fine">{s.fine}</p>}
              {s.links && <Links links={s.links} />}
            </div>
          </section>
        ))}
      </main>

      <nav className="route" aria-label="Stops">
        <ol>
          {route.map((s) => (
            <li key={s.id} style={{ left: `${(s.beat / LAST) * 100}%` }}>
              <a href={`#${s.id}`} onClick={jump(s.id)} aria-current={here.id === s.id ? "location" : undefined}><span>{s.nav}</span></a>
            </li>
          ))}
        </ol>
        <i className="busdot" aria-hidden="true" />
      </nav>
      <Shop shop={shop} onClose={() => setShopId(null)} onNext={nextShop} />
    </>
  );
}
