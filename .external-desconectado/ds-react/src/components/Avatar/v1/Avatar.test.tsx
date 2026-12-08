import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Avatar, avatarVariant } from "./Avatar";

describe("Avatar v1", () => {
  it("uses the same color for the same name", () => {
    expect(avatarVariant("Akira Tanaka")).toBe(avatarVariant("Akira Tanaka"));
    const { container } = render(<Avatar name="Akira Tanaka" />);
    expect(
      container
        .querySelector("[data-tmog-variant]")
        ?.getAttribute("data-tmog-variant"),
    ).toBe(avatarVariant("Akira Tanaka"));
    expect(screen.getByText("AT")).toBeTruthy();
  });

  it("renders an image when src is set", () => {
    render(<Avatar name="Akira Tanaka" src="/akira.png" alt="Akira" />);
    const image = screen.getByRole("img", { name: "Akira" });
    expect(image.tagName).toBe("IMG");
    expect(image.getAttribute("src")).toBe("/akira.png");
  });

  it("falls back to initials when the image fails", () => {
    render(<Avatar name="Akira Tanaka" src="/missing.png" alt="Akira" />);
    fireEvent.error(screen.getByRole("img", { name: "Akira" }));
    expect(screen.getByText("AT")).toBeTruthy();
    expect(document.querySelector("img")).toBeNull();
  });

  it("falls back to a user icon when there is no name or image", () => {
    const { container } = render(<Avatar />);
    expect(container.querySelector("svg")).toBeTruthy();
  });
});
