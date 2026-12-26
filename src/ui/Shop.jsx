import { useEffect, useRef } from "react";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Inside a shop: one project, told in short parts. */
export default function Shop({ shop, onClose, onNext }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (shop && !d.open) d.showModal();
    if (!shop && d.open) d.close();
    if (shop) d.scrollTop = 0;
  }, [shop]);
  return (
    <dialog ref={ref} className="shop" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-labelledby="shop-title">
      {shop && (
        <div className="shop-in">
          <header>
            {shop.local && <p lang="kn">{shop.local}</p>}
            <h2 id="shop-title">{shop.title}</h2>
            <button className="close" onClick={onClose} aria-label="Leave the shop">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg>
            </button>
          </header>
          <div className="shop-body">
            {shop.video && <video key={shop.id} src={shop.video[0]} poster={shop.video[1]} width="960" height="540" autoPlay={!calm()} controls={calm()} muted loop playsInline aria-label={`Short film of ${shop.title}`} />}
            {shop.image && <img src={shop.image} alt={`Screenshot of ${shop.title}`} loading="lazy" />}
            <dl>
              <dt>The problem</dt><dd>{shop.problem}</dd>
              <dt>What I built</dt><dd>{shop.built}</dd>
              <dt>Under the counter</dt><dd>{shop.detail}</dd>
              <dt>Made with</dt><dd>{shop.stack.join(", ")}</dd>
            </dl>
            <div className="row">
              {shop.links.map(([l, u], i) => <a key={u} className={i ? "btn ghost" : "btn"} href={u} target="_blank" rel="noopener noreferrer">{l}</a>)}
              <button className="btn ghost" onClick={onNext}>Next shop</button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
