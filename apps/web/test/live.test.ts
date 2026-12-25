import { expect, test } from "vitest";
import { createTranscript } from "../src/lib/live";
import { decodePcm, encodePcm, fromBase64, joinBytes, toBase64 } from "../src/lib/pcm";

test("audio survives encoding, little-endian and clipped", () => {
  const bytes = encodePcm(Float32Array.from([0, 1, -1, 2, 0.5]));
  expect([...bytes.slice(2, 6)]).toEqual([0xff, 0x7f, 0x00, 0x80]);
  const samples = decodePcm(fromBase64(toBase64(bytes)));
  [0, 1, -1, 1, 0.5].forEach((value, i) => expect(samples[i]).toBeCloseTo(value, 3));
  expect([...joinBytes([Uint8Array.of(1), Uint8Array.of(2, 3)])]).toEqual([1, 2, 3]);
});

test("streamed words become one message per speaker, then reset", () => {
  const transcript = createTranscript();
  transcript.add("assistant", "Well ");
  transcript.add("user", " I went");
  expect(transcript.add("assistant", "done!")).toEqual({ role: "assistant", content: "Well done!" });
  expect(transcript.take()).toEqual([{ role: "user", content: "I went" }, { role: "assistant", content: "Well done!" }]);
  expect(transcript.take()).toEqual([]);
});
