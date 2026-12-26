/** The button in the corner of a film. `of` says which one, for those who can't see it. */
export default function Pause({ paused, of, onClick }) {
  return (
    <button className="pause" onClick={onClick} aria-label={`${paused ? "Play" : "Pause"} ${of}`}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d={paused ? "M6 3.5v13l11-6.5z" : "M5 4h3.6v12H5zM11.4 4H15v12h-3.6z"} /></svg>
    </button>
  );
}
