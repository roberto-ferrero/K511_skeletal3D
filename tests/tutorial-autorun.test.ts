import { describe, expect, it } from "vitest";
import { readingTime } from "../packages/editor3d-lab/src/tutorial/TutorialLayer";

describe("tutorial autorun", () => {
  it("gives a short reading time that grows with the text, within limits", () => {
    expect(readingTime("")).toBe(2500);
    expect(readingTime("x".repeat(60))).toBe(4200);
    expect(readingTime("x".repeat(400))).toBe(8000);
  });
});
