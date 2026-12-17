// Pure rules for the farm dashboard: soil status, pump control and the simulated sensor step.

export type SoilStatus = "Dry" | "Normal" | "Wet";

/** Soil moisture (%) below this is Dry. */
export const DRY_BELOW = 35;
/** Soil moisture (%) above this is Wet. */
export const WET_ABOVE = 70;
/** Once running, the pump keeps watering until moisture reaches this (%). */
export const PUMP_STOP_AT = 60;
/** Milliseconds between sensor readings. */
export const TICK_MS = 3000;

export interface Reading {
  id: number;
  time: number;
  moisture: number;
  temperature: number;
  humidity: number;
  waterLevel: number;
  pumpOn: boolean;
}

export function soilStatus(moisture: number): SoilStatus {
  if (moisture < DRY_BELOW) return "Dry";
  if (moisture > WET_ABOVE) return "Wet";
  return "Normal";
}

/** Automatic irrigation: start the pump on dry soil, stop once well watered; off when automation is off. */
export function nextPumpState(input: { auto: boolean; pumpOn: boolean; moisture: number }): boolean {
  if (!input.auto) return false;
  if (input.moisture < DRY_BELOW) return true;
  if (input.moisture >= PUMP_STOP_AT) return false;
  return input.pumpOn;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const round1 = (v: number) => Math.round(v * 10) / 10;

/** One simulated sensor step. `rand` returns a number in [0, 1). */
export function nextReading(prev: Reading, auto: boolean, rand: () => number, now: number): Reading {
  const moisture = round1(
    clamp(prev.moisture + (prev.pumpOn ? 2.2 + rand() * 0.8 : -(0.6 + rand() * 0.6)), 0, 100),
  );
  let waterLevel = prev.pumpOn ? prev.waterLevel - 0.8 : prev.waterLevel;
  if (waterLevel < 12) waterLevel = 95; // tank refilled
  return {
    id: prev.id + 1,
    time: now,
    moisture,
    temperature: round1(clamp(prev.temperature + (rand() - 0.5) * 0.6, 18, 40)),
    humidity: round1(clamp(prev.humidity + (rand() - 0.5) * 1.5, 35, 95)),
    waterLevel: round1(waterLevel),
    pumpOn: nextPumpState({ auto, pumpOn: prev.pumpOn, moisture }),
  };
}
