import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";

import { Background } from "./Background";

describe("Background", () => {
  it("fills the page canvas with the flat background token", () => {
    const { container } = render(<Background />);
    const layer = container.firstElementChild;

    expect(layer).toHaveClass("absolute", "inset-0", "bg-background");
    expect(container.querySelector(".login-bg-pattern")).toBeNull();
    expect(container.querySelector(".login-bg-circle")).toBeNull();
  });
});
