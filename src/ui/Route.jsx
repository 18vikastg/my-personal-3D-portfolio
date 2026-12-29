import { useEffect, useRef, useState } from "react";
import { drawn } from "./loop";
import { chapters, stops } from "./stops";

const Arrow = ({ back }) => <svg viewBox="0 0 20 20" aria-hidden="true"><path d={back ? "M12.5 4 6.5 10l6 6" : "M7.5 4l6 6-6 6"} /></svg>;
const wide = `${100 / stops.length}%`;

/**
 * The route along the bottom of the screen: one stop back, one stop on, the bus
 * driving by itself, and a list of every stop with a picture of it.
 */
export default function Route({ here, go, tour }) {
  const [open, setOpen] = useState(false);
  const list = useRef(null), i = stops.findIndex((s) => s.id === here.id), before = stops[i - 1], after = stops[i + 1];
  useEffect(() => {
    const d = list.current;
    if (open && !d.open) { d.showModal(); d.querySelector("[aria-current]")?.scrollIntoView({ block: "center" }); }
    if (!open && d.open) d.close();
  }, [open]);
  const pick = (id) => (e) => { e.preventDefault(); setOpen(false); go(id); };
  const step = (s, name) => (
    <button className="step" onClick={() => go(s.id)} disabled={!s} aria-label={s ? `${name}: ${s.nav}` : `${name}: none`} title={s?.nav}><Arrow back={name === "Back"} /></button>
  );
  return (
    <>
      <nav className="route" aria-label="Stops">
        {step(before, "Back")}
        <ol className="line" style={{ "--one": wide }}>
          {chapters.map((c) => (
            <li key={c.name} className={`${c.stops.includes(here) ? "on" : ""} ${["", "one", "two"][c.stops.length] ?? ""}`} style={{ flexGrow: c.stops.length }}>
              <a className="part" href={`#${c.stops[0].id}`} onClick={pick(c.stops[0].id)}>{c.name}</a>
              <ol>
                {c.stops.map((s) => <li key={s.id}><a href={`#${s.id}`} onClick={pick(s.id)} aria-current={s.id === here.id ? "location" : undefined}><span>{s.nav}{s.when && <small>{s.when}</small>}</span></a></li>)}
              </ol>
            </li>
          ))}
          <i className="busdot" aria-hidden="true" />
        </ol>
        <button className="here" onClick={() => setOpen(true)} title="Show all stops">
          <b>{here.nav}</b><span>{here.when || `Stop ${i + 1} of ${stops.length}`}</span>
          <i className="busdot" aria-hidden="true" />
        </button>
        {step(after, "Next")}
        <button className="drive" onClick={tour.riding ? tour.stop : tour.start} disabled={!after && !tour.riding} aria-label={tour.riding ? "Pause" : "Drive me"} title={tour.riding ? undefined : "The bus drives by itself, and waits at every stop"}>
          {tour.pause > 0 && <i key={here.id} style={{ animationDuration: `${tour.pause}ms` }} aria-hidden="true" />}
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d={tour.riding ? "M5 4h3.4v12H5zM11.6 4H15v12h-3.4z" : "M6 3.6 16 10 6 16.4z"} /></svg>
          <span>{tour.riding ? "Pause" : "Drive me"}</span>
        </button>
        <button className="all" onClick={() => setOpen(true)}>All stops</button>
      </nav>

      <dialog ref={list} className="times" onClose={() => setOpen(false)} onClick={(e) => e.target === list.current && setOpen(false)} aria-labelledby="times-title">
        {open && (
          <div>
            <header>
              <h2 id="times-title">All stops</h2>
              <button className="close" onClick={() => setOpen(false)} aria-label="Close the list"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button>
            </header>
            {chapters.map((c) => (
              <section key={c.name} style={{ "--n": c.stops.length }}>
                <h3>{c.name}</h3>
                <ol>
                  {c.stops.map((s) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`} onClick={pick(s.id)} aria-current={s.id === here.id ? "location" : undefined}>
                        <img src={drawn(`stills/${s.id}-small.webp`)} alt="" width="240" height="135" loading="lazy" />
                        <b>{s.nav}</b>{s.when && <span>{s.when}</span>}
                      </a>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        )}
      </dialog>
    </>
  );
}
