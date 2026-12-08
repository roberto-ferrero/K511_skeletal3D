import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import React from "react";
import { Paginator, getPaginatorItems } from "./Paginator";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("getPaginatorItems", () => {
  it("lists every page when the window fits", () => {
    expect(getPaginatorItems(5, 3, 1, 1)).toEqual([1, 2, 3, 4, 5]);
  });

  it("collapses the right side on the first page", () => {
    expect(getPaginatorItems(10, 1, 1, 1)).toEqual([1, 2, 3, 4, 5, "dots", 10]);
  });

  it("collapses both sides in the middle", () => {
    expect(getPaginatorItems(10, 5, 1, 1)).toEqual([
      1,
      "dots",
      4,
      5,
      6,
      "dots",
      10,
    ]);
  });

  it("returns nothing when there are no pages", () => {
    expect(getPaginatorItems(0, 1, 1, 1)).toEqual([]);
  });
});

describe("Paginator v1", () => {
  it("renders outline pages and a filled current page", () => {
    wrap(<Paginator value={2} total={3} onChange={() => {}} />);
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "Page 2" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      screen
        .getByRole("button", { name: "Page 1" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  it("disables previous on the first page and next on the last", () => {
    const { rerender } = wrap(
      <Paginator value={1} total={4} onChange={() => {}} />,
    );
    expect(
      (
        screen.getByRole("button", {
          name: "Previous page",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    rerender(
      <MantineProvider>
        <Paginator value={4} total={4} onChange={() => {}} />
      </MantineProvider>,
    );
    expect(
      (screen.getByRole("button", { name: "Next page" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it("calls onChange for another page and for next", () => {
    const onChange = vi.fn();
    wrap(<Paginator value={2} total={5} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Page 3" }));
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
    expect(onChange.mock.calls).toEqual([[3], [3]]);
  });

  it("renders nothing when total is zero", () => {
    const { container } = wrap(
      <Paginator value={1} total={0} onChange={() => {}} />,
    );
    expect(container.querySelector("nav")).toBeNull();
  });

  it("end controls use the same size box as page numbers", () => {
    wrap(<Paginator value={2} total={3} onChange={() => {}} />);
    const prev = screen.getByRole("button", { name: "Previous page" });
    const next = screen.getByRole("button", { name: "Next page" });
    const page = screen.getByRole("button", { name: "Page 1" });

    for (const token of ["px-sm", "py-xxs", "rounded-lg"]) {
      expect(prev.className).toContain(token);
      expect(next.className).toContain(token);
      expect(page.className).toContain(token);
    }

    expect(prev.getAttribute("data-appearance")).toBe("outline");
    expect(next.getAttribute("data-appearance")).toBe("outline");
    expect(prev.className.split(/\s+/)).not.toContain("size-7");
    expect(next.className.split(/\s+/)).not.toContain("size-7");
    expect(prev.querySelector(".mantine-Button-section")).toBeNull();
    expect(next.querySelector(".mantine-Button-section")).toBeNull();
    expect(page.querySelector(".mantine-Button-section")).toBeNull();
  });

  it("has no axe violations", async () => {
    const { container } = wrap(
      <Paginator value={2} total={8} onChange={() => {}} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
