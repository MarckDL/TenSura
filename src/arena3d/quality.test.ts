import { expect, it } from "vitest";
import { createQualityGovernor } from "./quality";

const run = (governor: ReturnType<typeof createQualityGovernor>, ms: number, seconds: number) => {
  let changes = 0;
  for (let t = 0; t < seconds * 1000; t += ms) if (governor.frame(ms)) changes++;
  return changes;
};

it("auto baja con fotogramas lentos, sube tras mucho rato holgado y no oscila", () => {
  const governor = createQualityGovernor("auto");
  run(governor, 16.7, 5);
  expect(governor.low).toBe(false);
  run(governor, 30, 4);
  expect(governor.low).toBe(true);
  run(governor, 16.7, 5);
  expect(governor.low).toBe(true);
  run(governor, 16.7, 15);
  expect(governor.low).toBe(false);
  run(governor, 30, 4);
  expect(run(governor, 16.7, 60)).toBe(0); // segunda caída: se queda en baja
  expect(governor.low).toBe(true);
});

it("los ajustes fijos no cambian", () => {
  expect(run(createQualityGovernor("high"), 40, 20)).toBe(0);
  expect(createQualityGovernor("low").low).toBe(true);
});
