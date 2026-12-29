import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../lib/schedule-rules.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const { dailyBlocks, ruleBlock } = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));
const lunch = ruleBlock({
  id: "lunch", title: "Almuerzo", professional_key: "nurme", first_day: "2027-01-01",
  last_day: null, weekdays: [1, 2, 3, 4, 5], from_time: "13:30:00", to_time: "14:30:00", excluded_dates: [],
}, "Nurme");

test("lunch keeps January visits visible, protecting freed time automatically", () => {
  for (const [day, start] of [["2027-01-04", "13:30"], ["2027-01-05", "13:00"]]) {
    const visit = { professionalId: "nurme", startsAt: day + "T" + start + ":00", endsAt: day + "T15:00:00" };
    assert.deepEqual(dailyBlocks(day, [lunch], [visit]), []);
    const [restored] = dailyBlocks(day, [lunch], []);
    assert.equal(restored.startsAt, day + "T13:30:00");
    assert.equal(restored.endsAt, day + "T14:30:00");
  }
});

test("lunch respects closures, partial visits, inclusive end and an isolated exception", () => {
  const block = { ...lunch, rule: { ...lunch.rule, last_day: "2027-01-12", excluded_dates: ["2027-01-08"] } };
  for (const day of ["2026-12-31", "2027-01-08", "2027-01-09", "2027-01-10", "2027-01-13"]) {
    assert.equal(dailyBlocks(day, [block], []).length, 0);
  }
  assert.equal(dailyBlocks("2027-01-12", [block], []).length, 1);
  const closed = { professionalId: null, startsAt: "2027-01-06T00:00:00", endsAt: "2027-01-07T00:00:00" };
  assert.deepEqual(dailyBlocks("2027-01-06", [block, closed], []), [closed]);
  const visit = { professionalId: "nurme", startsAt: "2027-01-07T13:45:00", endsAt: "2027-01-07T14:00:00" };
  const parts = dailyBlocks("2027-01-07", [block, closed], [visit]);
  assert.equal(parts.length, 2);
  assert.equal(parts[0].endsAt, visit.startsAt);
  assert.equal(parts[1].startsAt, visit.endsAt);
});
