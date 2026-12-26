import { useState } from "react";

const STEPS = [
  ["Your turn. This one won’t switch on.", "Take the battery out"],
  ["Good. Now put it back.", "Put it back"],
  ["It’s on. You’d be surprised how often that works.", "Next phone, please"],
];

/** Fix the phone. The one in the picture comes apart and wakes up. */
export default function Repair({ onStep }) {
  const [step, setStep] = useState(0);
  const go = () => { const next = (step + 1) % STEPS.length; setStep(next); onStep(next); };
  return (
    <div className="repair">
      <p role="status">{STEPS[step][0]}</p>
      <button className="btn" onClick={go}>{STEPS[step][1]}</button>
    </div>
  );
}
