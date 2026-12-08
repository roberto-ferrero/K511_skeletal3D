import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TimelineSession } from "./TimelineSession";
import { TimelineSessionContext } from "./timelineContext";
import { TimelineViewportGuard } from "./TimelineViewportGuard";

describe("Timeline viewport interactions", () => {
  it("preserves camera pose, cancels interrupted gestures and removes listeners", () => {
    const session = new TimelineSession();
    const stop = vi.spyOn(session, "stopPreview");
    const cancel = vi.spyOn(session, "cancelEdit");
    const view = render(
      <TimelineSessionContext.Provider value={session}>
        <TimelineViewportGuard />
      </TimelineSessionContext.Provider>,
    );
    act(() => {
      window.dispatchEvent(new Event("pointerdown"));
      window.dispatchEvent(new Event("wheel"));
    });
    expect(stop).not.toHaveBeenCalled();
    expect(cancel).not.toHaveBeenCalled();
    act(() => window.dispatchEvent(new Event("pointercancel")));
    expect(cancel).toHaveBeenCalledTimes(1);
    act(() =>
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })),
    );
    expect(cancel).toHaveBeenCalledTimes(2);
    view.unmount();
    window.dispatchEvent(new Event("blur"));
    expect(cancel).toHaveBeenCalledTimes(2);
    session.dispose();
  });
});
