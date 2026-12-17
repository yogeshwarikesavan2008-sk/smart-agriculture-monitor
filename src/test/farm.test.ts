import { describe, expect, it } from "vitest";
import { nextPumpState, soilStatus } from "@/lib/farm";

describe("soil status", () => {
  it("labels soil as Dry, Normal or Wet", () => {
    expect(soilStatus(20)).toBe("Dry");
    expect(soilStatus(34.9)).toBe("Dry");
    expect(soilStatus(35)).toBe("Normal");
    expect(soilStatus(70)).toBe("Normal");
    expect(soilStatus(70.1)).toBe("Wet");
    expect(soilStatus(90)).toBe("Wet");
  });
});

describe("automatic irrigation", () => {
  it("starts the pump when soil is dry", () => {
    expect(nextPumpState({ auto: true, pumpOn: false, moisture: 30 })).toBe(true);
  });
  it("keeps watering until the soil is well watered, then stops", () => {
    expect(nextPumpState({ auto: true, pumpOn: true, moisture: 50 })).toBe(true);
    expect(nextPumpState({ auto: true, pumpOn: true, moisture: 60 })).toBe(false);
  });
  it("does not start the pump on normal soil", () => {
    expect(nextPumpState({ auto: true, pumpOn: false, moisture: 50 })).toBe(false);
  });
  it("keeps the pump off when automatic irrigation is off", () => {
    expect(nextPumpState({ auto: false, pumpOn: true, moisture: 10 })).toBe(false);
  });
});
