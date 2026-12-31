import { expect, test } from "vitest";
import { groupByDay, relativeDay } from "@/lib/history";

const at = (day: number, hour: number) => new Date(2026, 4, day, hour).getTime();
const roll = (time: number) => ({ time, mod: 0, dice: [] });

test("groups rolls from the same day", () => {
  const days = groupByDay([roll(at(3, 9)), roll(at(3, 1)), roll(at(1, 23))]);

  expect(days.map((day) => day.rolls.length)).toEqual([2, 1]);
});

test("names today and yesterday by the calendar, not by 24 hours", () => {
  const now = at(3, 1);

  expect(relativeDay(at(3, 0), now)).toBe("today");
  expect(relativeDay(at(2, 0), now)).toBe("yesterday");
  expect(relativeDay(at(1, 23), now)).toBeNull();
});

test("keeps one group per day after the clock was moved back", () => {
  const at = (day: number) => ({ time: new Date(2026, 0, day, 12).getTime(), mod: 0, dice: [] });

  const days = groupByDay([at(10), at(9), at(10)]);

  expect(days.map(({ rolls }) => rolls.length)).toEqual([2, 1]);
});
