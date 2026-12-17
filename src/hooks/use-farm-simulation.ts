import { useCallback, useEffect, useRef, useState } from "react";
import { nextPumpState, nextReading, TICK_MS, type Reading } from "@/lib/farm";

const HISTORY = 40;

function seedHistory(now: number): Reading[] {
  let r: Reading = {
    id: 0,
    time: now - 20 * TICK_MS,
    moisture: 54,
    temperature: 28.4,
    humidity: 64,
    waterLevel: 82,
    pumpOn: false,
  };
  const out = [r];
  for (let i = 1; i <= 20; i++) {
    r = nextReading(r, true, Math.random, now - (20 - i) * TICK_MS);
    out.push(r);
  }
  return out;
}

/** Simulated live sensor feed. Readings start empty and fill in the browser only. */
export function useFarmSimulation() {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [auto, setAutoState] = useState(true);
  const autoRef = useRef(auto);

  useEffect(() => {
    setReadings(seedHistory(Date.now()));
    const timer = setInterval(() => {
      const now = Date.now();
      const r1 = Math.random();
      const r2 = Math.random();
      const r3 = Math.random();
      const picks = [r1, r2, r3];
      setReadings((prev) => {
        const last = prev[prev.length - 1];
        if (!last) return prev;
        let i = 0;
        const rand = () => picks[i++ % picks.length] ?? 0.5;
        return [...prev.slice(-(HISTORY - 1)), nextReading(last, autoRef.current, rand, now)];
      });
    }, TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const setAuto = useCallback((value: boolean) => {
    autoRef.current = value;
    setAutoState(value);
    // Apply the pump rule right away so the indicator reacts to the button.
    setReadings((prev) => {
      const last = prev[prev.length - 1];
      if (!last) return prev;
      const pumpOn = nextPumpState({ auto: value, pumpOn: last.pumpOn, moisture: last.moisture });
      return [...prev.slice(0, -1), { ...last, pumpOn }];
    });
  }, []);

  return { readings, auto, setAuto };
}
