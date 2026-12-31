import { describe, expect, test } from "vitest";
import { translate } from "@/i18n";
import en from "@/i18n/en.json";
import pl from "@/i18n/pl.json";

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe("translation files", () => {
  test("have the same keys", () => {
    expect(Object.keys(pl).sort()).toEqual(Object.keys(en).sort());
  });

  test.each(Object.keys(en) as (keyof typeof en)[])("have a complete text for %s", (key) => {
    expect(en[key].trim()).not.toBe("");
    expect(pl[key].trim()).not.toBe("");
    expect(placeholders(pl[key])).toEqual(placeholders(en[key]));
  });
});

describe("translate", () => {
  test("names dice the Polish way", () => {
    expect(translate("pl", "die", { sides: 20 })).toBe("k20");
    expect(translate("en", "die", { sides: 20 })).toBe("d20");
  });

  test("returns the text in the given language", () => {
    expect(translate("en", "done")).toBe("Done");
    expect(translate("pl", "done")).toBe("Gotowe");
  });

  test("fills in the parameters", () => {
    expect(translate("en", "addDie", { die: "d20" })).toBe("Add d20");
  });

  test("leaves a missing parameter visible", () => {
    expect(translate("en", "addDie")).toBe("Add {die}");
  });
});
