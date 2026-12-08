import {
  formatDateTime,
  parseServerDateTime,
  serverDateTimeValue,
} from "./formatDate";

describe("parseServerDateTime", () => {
  it("parses ISO strings with Z as UTC", () => {
    expect(parseServerDateTime("2026-06-15T14:30:00Z").toISOString()).toBe(
      "2026-06-15T14:30:00.000Z",
    );
  });

  it("treats ISO strings without timezone as UTC", () => {
    expect(parseServerDateTime("2026-06-15T14:30:00").toISOString()).toBe(
      "2026-06-15T14:30:00.000Z",
    );
  });
});

describe("formatDateTime", () => {
  it("returns '-' for empty values", () => {
    expect(formatDateTime()).toBe("-");
    expect(formatDateTime(null)).toBe("-");
    expect(formatDateTime("")).toBe("-");
  });

  it("formats UTC timestamps in a fixed locale and timezone", () => {
    expect(
      formatDateTime("2026-06-15T14:30:00Z", {
        locale: "en-US",
        timeZone: "America/New_York",
      }),
    ).toBe("Jun 15, 2026, 10:30 AM");
  });

  it("formats naive server timestamps the same as UTC", () => {
    const withZ = formatDateTime("2026-06-15T14:30:00Z", {
      locale: "en-US",
      timeZone: "UTC",
    });
    const withoutZ = formatDateTime("2026-06-15T14:30:00", {
      locale: "en-US",
      timeZone: "UTC",
    });
    expect(withoutZ).toBe(withZ);
  });

  it("returns the raw string when parsing fails", () => {
    expect(formatDateTime("not-a-date")).toBe("not-a-date");
  });
});

describe("serverDateTimeValue", () => {
  it("returns 0 for empty values", () => {
    expect(serverDateTimeValue()).toBe(0);
    expect(serverDateTimeValue(null)).toBe(0);
  });

  it("returns comparable timestamps for naive and z-suffixed values", () => {
    expect(serverDateTimeValue("2026-06-15T14:30:00Z")).toBe(
      serverDateTimeValue("2026-06-15T14:30:00"),
    );
  });
});
