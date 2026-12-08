import { describe, expect, it } from "vitest";

import { isValidWebLinkUrl } from "./webLinkUrl";

describe("isValidWebLinkUrl", () => {
  it("accepts http and https URLs", () => {
    expect(isValidWebLinkUrl("https://example.com")).toBe(true);
    expect(isValidWebLinkUrl("http://example.com/path")).toBe(true);
  });

  it("rejects other schemes", () => {
    expect(isValidWebLinkUrl("ftp://example.com")).toBe(false);
    expect(isValidWebLinkUrl("not-a-url")).toBe(false);
  });
});
