import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { ThemeProvider } from "./ThemeProvider";

describe("ThemeProvider", () => {
  it("renders children without error (happy path)", () => {
    const { getByText } = render(
      <ThemeProvider>
        <span>Hello</span>
      </ThemeProvider>,
    );
    expect(getByText("Hello")).toBeTruthy();
  });

  it("injects light CSS vars onto document root by default", () => {
    render(
      <ThemeProvider>
        <span />
      </ThemeProvider>,
    );
    const value = document.documentElement.style.getPropertyValue(
      "--tmog-tokens-light-color-background",
    );
    expect(value.length).toBeGreaterThan(0);
  });

  it("removes CSS vars on unmount (cleanup path)", () => {
    const { unmount } = render(
      <ThemeProvider>
        <span />
      </ThemeProvider>,
    );
    unmount();
    const value = document.documentElement.style.getPropertyValue(
      "--tmog-tokens-light-color-background",
    );
    expect(value).toBe("");
  });

  it("accepts colorScheme prop without error", () => {
    expect(() =>
      render(
        <ThemeProvider colorScheme="dark">
          <span />
        </ThemeProvider>,
      ),
    ).not.toThrow();
  });

  it("injects both light and dark color vars simultaneously on mount", () => {
    render(
      <ThemeProvider>
        <span />
      </ThemeProvider>,
    );
    const lightValue = document.documentElement.style.getPropertyValue(
      "--tmog-tokens-light-color-background",
    );
    const darkValue = document.documentElement.style.getPropertyValue(
      "--tmog-tokens-dark-color-background",
    );
    expect(lightValue.length).toBeGreaterThan(0);
    expect(darkValue.length).toBeGreaterThan(0);
  });

  it("does not re-inject vars when colorScheme changes", () => {
    const { rerender } = render(
      <ThemeProvider colorScheme="light">
        <span />
      </ThemeProvider>,
    );
    const valueBefore = document.documentElement.style.getPropertyValue(
      "--tmog-tokens-light-color-primary",
    );
    rerender(
      <ThemeProvider colorScheme="dark">
        <span />
      </ThemeProvider>,
    );
    const valueAfter = document.documentElement.style.getPropertyValue(
      "--tmog-tokens-light-color-primary",
    );
    expect(valueAfter).toBe(valueBefore);
    expect(valueAfter.length).toBeGreaterThan(0);
  });
});
