import { formatBytes } from "./formatBytes";

describe("formatBytes", () => {
  it("returns '0 B' for 0", () => {
    expect(formatBytes(0)).toBe("0 B");
  });

  it("formats 1024 bytes as '1.0 KB'", () => {
    expect(formatBytes(1024)).toBe("1.0 KB");
  });

  it("formats 1 GB correctly", () => {
    expect(formatBytes(1073741824)).toBe("1.0 GB");
  });
});
