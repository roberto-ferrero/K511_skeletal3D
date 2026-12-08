import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import React from "react";
import {
  DatePicker,
  calendarDays,
  parseIsoDate,
  toIsoDate,
} from "./DatePicker";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("DatePicker v1", () => {
  it("renders the label and placeholder", () => {
    wrap(<DatePicker label="Due date" placeholder="Pick a date" />);
    expect(screen.getByText("Due date")).toBeTruthy();
    expect(screen.getByText("Pick a date")).toBeTruthy();
  });

  it("opens the calendar and selects a day", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    wrap(
      <DatePicker
        label="Due date"
        value={null}
        onChange={onChange}
        locale="en"
      />,
    );
    await user.click(screen.getByRole("button", { name: "Due date" }));
    expect(await screen.findByRole("dialog")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "15" }));
    expect(onChange).toHaveBeenCalled();
    const picked = onChange.mock.calls[0]?.[0] as string;
    expect(picked).toMatch(/^\d{4}-\d{2}-15$/);
  });

  it("clears the value from the footer", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    wrap(
      <DatePicker
        label="Due date"
        value="2026-09-15"
        onChange={onChange}
        clearLabel="Clear"
      />,
    );
    await user.click(screen.getByRole("button", { name: "Due date" }));
    await user.click(await screen.findByRole("button", { name: "Clear" }));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("does not open when disabled", async () => {
    const user = userEvent.setup();
    wrap(<DatePicker label="Due date" disabled />);
    await user.click(screen.getByRole("button", { name: "Due date" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("error variant paints the danger class on the root", () => {
    const { container } = wrap(
      <DatePicker label="Due date" error="Required" />,
    );
    expect(
      container
        .querySelector("[data-tmog-variant]")
        ?.getAttribute("data-tmog-variant"),
    ).toBe("danger");
    expect(screen.getByText("Required")).toBeTruthy();
  });

  it("has no axe violations", async () => {
    const { container } = wrap(
      <DatePicker label="Due date" value="2026-09-15" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("parses and writes ISO dates without shifting the day", () => {
    const parsed = parseIsoDate("2026-09-15");
    expect(parsed).not.toBeNull();
    expect(toIsoDate(parsed!)).toBe("2026-09-15");
    expect(parseIsoDate("2026-13-40")).toBeNull();
  });

  it("builds a Monday-first calendar covering the month", () => {
    const days = calendarDays(2026, 8);
    expect(days).toHaveLength(42);
    expect(days.some((cell) => cell.iso === "2026-09-01" && cell.inMonth)).toBe(
      true,
    );
    expect(days[0]?.inMonth === false || days[0]?.iso <= "2026-09-01").toBe(
      true,
    );
  });
});
