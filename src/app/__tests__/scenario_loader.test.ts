import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { ScenarioLesson } from "../data/scenarios/scenarioService";
const source = JSON.parse(
  readFileSync("src/app/data/scenarios/curriculumScenarios.json", "utf8")
) as ScenarioLesson[];
import {
  getScenarioForLesson,
  getScenariosForUnit,
  loadScenariosForUnit,
} from "../data/scenarios/scenarioService";

describe("Bounded scenario loading preserves authored references", () => {
  beforeAll(async () => {
    await Promise.all([...new Set(source.map((item) => item.unitId))].map(loadScenariosForUnit));
  });
  it("retains every original audio path, transcript and lesson identity", () => {
    for (const scenario of source)
      expect(getScenarioForLesson(scenario.lessonId)).toEqual(scenario);
  });
  it("does not duplicate lessons on repeated loads", async () => {
    const unit = source[0].unitId,
      count = getScenariosForUnit(unit).length;
    await Promise.all([loadScenariosForUnit(unit), loadScenariosForUnit(unit)]);
    expect(getScenariosForUnit(unit)).toHaveLength(count);
  });
  it("keeps an unknown unit empty", async () => {
    await loadScenariosForUnit("not-a-unit");
    expect(getScenariosForUnit("not-a-unit")).toEqual([]);
  });
});
