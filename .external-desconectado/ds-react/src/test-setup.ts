import { expect, vi, afterEach } from "vitest";
import { cleanup, act } from "@testing-library/react";
import * as matchers from "vitest-axe/matchers";
import "vitest-axe/extend-expect";
import { configureAxe } from "vitest-axe";

expect.extend(matchers);

// In singleFork mode, @testing-library/react's auto-cleanup (registered at
// module level) can fail silently between tests sharing the same JSDOM worker.
// Registering cleanup explicitly here ensures it always runs after each test.
// We also remove Mantine's shared portal node, which lives on document.body
// outside the render container and survives React's cleanup() call.
// Mantine's Popover and other async components leave pending React state updates
// between tests in singleFork mode. Flushing with act() before cleanup prevents
// those accumulated updates from making cleanup() take 10+ seconds in later tests.
afterEach(async () => {
  await act(async () => {});
  cleanup();
  document
    .querySelectorAll("[data-mantine-shared-portal-node], [data-portal='true']")
    .forEach((el) => el.remove());
});

// color-contrast needs real computed styles and canvas — both unavailable in jsdom.
// With non-zero getBoundingClientRect, axe treats every element as visible and runs
// this rule on all of them, making each axe() call take tens of seconds in CI.
// Disable it globally; jsdom cannot reliably check color contrast anyway.
configureAxe({
  globalOptions: {
    rules: [
      { id: "color-contrast", enabled: false },
      { id: "color-contrast-enhanced", enabled: false },
    ],
  },
});

globalThis.ResizeObserver = class ResizeObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
};

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Floating UI uses getBoundingClientRect to position floating elements. In
// jsdom every element returns zero dimensions, which causes flip() to oscillate
// between "top" and "bottom" indefinitely (each position change re-triggers
// Mantine's useIsomorphicEffect → new setTimeout → re-render → flip again).
// Returning non-zero dimensions gives Floating UI a stable layout to settle on.
Element.prototype.getBoundingClientRect = vi.fn(() => ({
  width: 100,
  height: 100,
  top: 0,
  left: 0,
  bottom: 100,
  right: 100,
  x: 0,
  y: 0,
  toJSON: () => ({}),
}));
