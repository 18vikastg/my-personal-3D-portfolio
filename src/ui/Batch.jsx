import { useState } from "react";

const clock = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/** A toy of the thing Vikas builds: a batch that waits for a signature, and the trail it leaves. */
export default function Batch({ onSign }) {
  const [at, setAt] = useState(null);
  const sign = (on) => { setAt(on ? clock() : null); onSign(on); };
  return (
    <div className="batch">
      <ol aria-live="polite">
        <li>Filled by the line</li>
        <li>Checked by quality, on a parallel branch</li>
        {at ? <li className="you"><b>Signed by you</b> at {at}</li> : <li className="wait">Waiting for a signature</li>}
        {at && <li className="you">Released to packing at {at}</li>}
      </ol>
      {at ? <button className="btn ghost" onClick={() => sign(false)}>Start again</button> : <button className="btn" onClick={() => sign(true)}>Sign and release</button>}
    </div>
  );
}
