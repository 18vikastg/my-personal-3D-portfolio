import { useCallback, useEffect, useRef, useState } from "react";
import { stops } from "./stops";
import { beatNow } from "./scroll";
import { goTo, halt, onTakeOver } from "./goTo";

/** How long the bus waits, so that the words at a stop can be read. In the street of shops, two of the films play. */
const wait = (s) => s.list === "shops" ? 16500 : 1900 + [s.title, ...(s.text || []), s.note || ""].join(" ").split(/\s+/).length * 165 + (s.toy || s.list ? 2500 : 0);

/**
 * The bus drives by itself: on to the next stop, a pause to read, and on again.
 * As soon as somebody scrolls, it stays where it is.
 *   riding  whether it is driving by itself
 *   pause   how long it waits at this stop, in milliseconds, or 0 on the way
 */
export function useTour(state) {
  const [riding, setRiding] = useState(false), [pause, setPause] = useState(0);
  const run = useRef(null);
  const stop = useCallback(() => { run.current?.abort(); run.current = null; halt(); setRiding(false); setPause(0); }, []);
  const start = useCallback(async () => {
    run.current?.abort();
    const { signal } = (run.current = new AbortController());
    setRiding(true);
    for (;;) {
      const next = stops.find((s) => s.beat > beatNow() + 0.3);
      if (!next || !(await goTo(next.id, state.current)) || signal.aborted) break;
      const ms = wait(next), rest = new AbortController();
      setPause(ms);
      const left = await new Promise((done) => {
        const t = setTimeout(() => done(true), ms), quit = () => { clearTimeout(t); done(false); };
        signal.addEventListener("abort", quit, { signal: rest.signal });
        onTakeOver(quit, rest.signal);
      });
      rest.abort();
      setPause(0);
      if (!left || signal.aborted) break;
    }
    if (!signal.aborted) stop();
  }, [state, stop]);
  useEffect(() => stop, [stop]);
  return { riding, pause, start, stop };
}
