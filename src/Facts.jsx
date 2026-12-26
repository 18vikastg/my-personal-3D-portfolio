import { education, jobs, me, reels, research, shops, signs, skills, smaller, start, stops } from "./story";
import Clip from "./ui/Clip";

const Part = ({ title, show = true, children }) => (show ? <section><h2>{title}</h2>{children}</section> : null);
const Links = ({ links }) => <p className="go">{links.map(([label, url]) => <a key={url} href={url}>{label}</a>)}</p>;
const film = stops.find((s) => s.id === "film");

/** Everything a recruiter needs, on one plain page that prints well. */
export default function Facts() {
  return (
    <div className="facts">
      <header>
        <a className="plate" href="/">Take the ride instead</a>
        <h1>{me.name}</h1>
        <p className="lead">{start.job}. {start.facts}</p>
        <p className="row">
          <a className="btn" href={me.resume}>Résumé (PDF)</a>
          <a className="btn ghost" href={`mailto:${me.email}`}>{me.email}</a>
        </p>
        <ul className="links">{me.links.map(([name, url]) => <li key={url}><a href={url}>{name}</a></li>)}</ul>
      </header>
      <main>
        <Part title="Experience" show={jobs.length > 0}>
          {jobs.map((j) => (
            <article key={j.role + j.company}>
              <h3>{j.role}, {j.company}</h3>
              <p className="when">{j.when}{j.how ? `. ${j.how}` : ""}</p>
              <ul>{j.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <p className="with">{j.stack}</p>
            </article>
          ))}
        </Part>
        <Part title="Projects" show={shops.length > 0}>
          {shops.map((s) => (
            <article key={s.id} id={s.id} className={s.video && "shown"}>
              <h3>{s.title}</h3>
              <p className="when">{s.line}</p>
              {s.video && <Clip of={s.title} src={s.video[0]} poster={s.video[1]} />}
              <div>
                <p>{s.built} {s.detail}</p>
                <p className="with">{s.stack.join(", ")}</p>
                <Links links={s.links} />
              </div>
            </article>
          ))}
          {smaller.length > 0 && (
            <article>
              <h3>Smaller things</h3>
              <ul>{smaller.map(([name, about, url]) => <li key={url}><a href={url}>{name}</a>. {about}.</li>)}</ul>
            </article>
          )}
        </Part>
        <Part title="Research" show={research.length > 0}>
          {research.map((r) => (
            <article key={r.title}>
              <h3>{r.title}</h3>
              <p>{r.text}</p>
              {r.link && <Links links={[r.link]} />}
            </article>
          ))}
        </Part>
        <Part title="Education" show={education.length > 0}>
          {education.map(([what, where]) => <article key={what}><h3>{what}</h3><p>{where}</p></article>)}
        </Part>
        <Part title="Skills" show={skills.length > 0}>
          <article><dl>{skills.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></article>
        </Part>
        <Part title="Outside work" show={film || reels.length > 0}>
          {film && (
            <article className={signs.cinema.film && "shown"}>
              <h3>Films</h3>
              {signs.cinema.film && <Clip of={film.title} src={signs.cinema.film} poster={signs.cinema.poster} />}
              <div>
                <p>{film.about}</p>
                <Links links={film.links} />
              </div>
            </article>
          )}
          {reels.length > 0 && (
            <article>
              <h3>Reels</h3>
              <ul>{reels.map(([title, , url]) => <li key={url}><a href={url}>{title}</a></li>)}</ul>
            </article>
          )}
        </Part>
      </main>
    </div>
  );
}
