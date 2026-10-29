import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { VerticalSplit } from "@k511/ds";
afterEach(() => vi.restoreAllMocks());
function mount() {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    width: 300,
    height: 600,
    right: 300,
    bottom: 600,
    toJSON: () => ({}),
  });
  render(
    <VerticalSplit
      first={<p>Library</p>}
      second={<p>Hierarchy</p>}
      label="Resize panels"
      initialRatio={0.5}
      minFirst={100}
      minSecond={100}
    />,
  );
  const handle = screen.getByRole("separator", { name: "Resize panels" });
  let captured = false;
  handle.setPointerCapture = vi.fn(() => {
    captured = true;
  });
  handle.hasPointerCapture = vi.fn(() => captured);
  handle.releasePointerCapture = vi.fn(() => {
    captured = false;
  });
  function pointer(type: string, y: number, id = 1) {
    const event = new MouseEvent(type, {
      bubbles: true,
      clientY: y,
      button: 0,
    });
    Object.defineProperty(event, "pointerId", { value: id });
    fireEvent(handle, event);
  }
  return { handle, pointer };
}
describe("VerticalSplit", () => {
  it("bounds pointer resizing, ignores other pointers, commits release and restores cancellation", () => {
    const { handle, pointer } = mount();
    const initial = handle.getAttribute("aria-valuenow");
    pointer("pointerdown", 200);
    pointer("pointermove", 250, 2);
    expect(handle).toHaveAttribute("aria-valuenow", initial);
    pointer("pointermove", 900);
    expect(handle.getAttribute("aria-valuenow")).toBe(
      handle.getAttribute("aria-valuemax"),
    );
    fireEvent.keyDown(handle, { key: "Escape" });
    expect(handle).toHaveAttribute("aria-valuenow", initial);
    expect(handle.releasePointerCapture).toHaveBeenCalledWith(1);
    pointer("pointerdown", 200);
    pointer("pointermove", 240);
    pointer("pointerup", 240);
    const committed = handle.getAttribute("aria-valuenow");
    expect(Number(committed)).toBeGreaterThan(Number(initial));
    fireEvent.lostPointerCapture(handle);
    expect(handle).toHaveAttribute("aria-valuenow", committed);
    pointer("pointerdown", 200);
    pointer("pointermove", 260);
    pointer("pointercancel", 260);
    expect(handle).toHaveAttribute("aria-valuenow", committed);
  });
  it("supports keyboard limits and cancels a drag on window blur", () => {
    const { handle, pointer } = mount();
    expect(handle).toHaveAttribute("aria-orientation", "horizontal");
    expect(
      document.getElementById(handle.getAttribute("aria-controls")!),
    ).toHaveTextContent("Library");
    fireEvent.keyDown(handle, { key: "End" });
    expect(handle.getAttribute("aria-valuenow")).toBe(
      handle.getAttribute("aria-valuemax"),
    );
    fireEvent.keyDown(handle, { key: "Home" });
    expect(handle.getAttribute("aria-valuenow")).toBe(
      handle.getAttribute("aria-valuemin"),
    );
    fireEvent.keyDown(handle, { key: "ArrowDown" });
    expect(Number(handle.getAttribute("aria-valuenow"))).toBeGreaterThan(
      Number(handle.getAttribute("aria-valuemin")),
    );
    fireEvent.keyDown(handle, { key: "ArrowUp" });
    const before = handle.getAttribute("aria-valuenow");
    pointer("pointerdown", 200);
    pointer("pointermove", 300);
    fireEvent.blur(window);
    expect(handle).toHaveAttribute("aria-valuenow", before);
  });
});
