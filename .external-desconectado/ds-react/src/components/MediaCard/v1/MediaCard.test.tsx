import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { MediaCard } from "./MediaCard";

describe("MediaCard v1", () => {
  it("renders title, module chip, and progress", () => {
    render(
      <MediaCard
        variant="secondary"
        moduleLabel="Game Engine"
        title="Mundo 1985"
        description="Escena de ciudad retro en progreso"
        meta="Build 0.9.2 · Hace 2h"
        statusLabel="En desarrollo"
        progressLabel="68%"
      />,
    );
    expect(screen.getByText("Mundo 1985")).toBeTruthy();
    expect(screen.getByText("Game Engine")).toBeTruthy();
    expect(screen.getByText("68%")).toBeTruthy();
  });

  it("selected sets data-selected", () => {
    const { container } = render(
      <MediaCard variant="primary" title="Historia de NES" selected />,
    );
    expect(container.querySelector("[data-selected='true']")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <MediaCard variant="positive" title="Proyecto TMOG" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
