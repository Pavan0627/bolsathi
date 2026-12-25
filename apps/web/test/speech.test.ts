import { expect, test } from "vitest";
import { splitByLanguage, wordsHeard } from "../src/lib/speech";

test("mixed replies are split so each script gets its own voice", () => {
  expect(splitByLanguage("Say went. कारण भूतकाळ आहे. Try again!", "mr-IN")).toEqual([
    { text: "Say went. ", lang: "en-IN" }, { text: "कारण भूतकाळ आहे. ", lang: "mr-IN" }, { text: "Try again!", lang: "en-IN" },
  ]);
});

test("heard words ignore case and punctuation, and count repeats once each", () => {
  const missed = (target: string, heard: string) => wordsHeard(target, heard).filter((w) => !w.heard).map((w) => w.word);
  expect(missed("I am fine, thank you.", "i am fine thank you")).toEqual([]);
  expect(missed("very very good", "very good")).toEqual(["very"]);
});
