import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Card, type CardVariant } from "./Card";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Card v1", () => {
  it("renders title text", () => {
    wrap(<Card title="INICIO" />);
    expect(screen.getByText("INICIO")).toBeTruthy();
  });

  it("renders subtitle text", () => {
    wrap(<Card title="INICIO" subtitle="Panel Principal" />);
    expect(screen.getByText("Panel Principal")).toBeTruthy();
  });

  it("renders children in the body", () => {
    wrap(<Card title="INICIO">Scene preview</Card>);
    expect(screen.getByText("Scene preview")).toBeTruthy();
  });

  it("renders actions in the header", () => {
    wrap(<Card title="INICIO" actions={<button type="button">Open</button>} />);
    expect(screen.getByRole("button", { name: "Open" })).toBeTruthy();
  });

  it("icon renders a leading wrap in the header", () => {
    const { container } = wrap(<Card title="INICIO" icon="layers" />);
    expect(container.querySelector(".tmog-icon")).toBeTruthy();
  });

  it("omitting header props renders no header", () => {
    wrap(<Card>Body only</Card>);
    expect(screen.getByText("Body only")).toBeTruthy();
    expect(screen.queryByText("INICIO")).toBeNull();
  });

  it.each([
    ["default", "border-primary", "hover:shadow-glow-primary"],
    ["primary", "border-primary", "hover:shadow-glow-primary"],
    ["secondary", "border-secondary", "hover:shadow-glow-secondary"],
    ["danger", "border-danger", "hover:shadow-glow-danger"],
    ["positive", "border-positive", "hover:shadow-glow-positive"],
    ["accent", "border-accent", "hover:shadow-glow-accent"],
    ["third", "border-third", "hover:shadow-glow-third"],
  ] as [CardVariant, string, string][])(
    "%s variant applies %s and hover glow %s",
    (variant, borderClass, glowClass) => {
      const { container } = wrap(<Card variant={variant} title="Label" />);
      const root = container.querySelector(".mantine-Card-root");
      const classes = root?.className.split(/\s+/) ?? [];
      expect(classes).toContain("border");
      expect(classes).not.toContain("border-2");
      expect(classes).toContain(borderClass);
      expect(classes).toContain(glowClass);
      expect(classes).not.toContain(glowClass.replace("hover:", ""));
    },
  );

  it("does not lift by default", () => {
    const { container } = wrap(<Card title="INICIO" />);
    const classes =
      container.querySelector(".mantine-Card-root")?.className.split(/\s+/) ??
      [];
    expect(classes).not.toContain("hover:-translate-y-0.5");
  });

  it("lift adds the project hover raise", () => {
    const { container } = wrap(<Card title="INICIO" lift />);
    const classes =
      container.querySelector(".mantine-Card-root")?.className.split(/\s+/) ??
      [];
    expect(classes).toContain("hover:-translate-y-0.5");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(
      <Card title="INICIO" subtitle="Panel Principal">
        Content
      </Card>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("glow appearance is a shell without the titled header", () => {
    const { container } = wrap(
      <Card appearance="glow" variant="accent" title="Ignored">
        KPI
      </Card>,
    );
    const shell = container.querySelector("[data-appearance='glow']");
    expect(shell?.textContent).toContain("KPI");
    expect(shell?.getAttribute("data-tmog-variant")).toBe("accent");
    expect(shell?.className).toContain("w-full");
    expect(screen.queryByText("Ignored")).toBeNull();
  });

  it("project appearance renders title, description, status, tags, and meta", () => {
    wrap(
      <Card
        appearance="project"
        variant="accent"
        title="Landing Cosmética Lunar"
        description="Página principal con hero animado."
        statusLabel="Publicado"
        statusVariant="positive"
        tags={["ecommerce", "beauty"]}
        pages="7 pág."
        views={4820}
        updatedAt="hace 2 h"
      />,
    );
    expect(screen.getByText("Landing Cosmética Lunar")).toBeTruthy();
    expect(screen.getByText("Página principal con hero animado.")).toBeTruthy();
    expect(screen.getByText("Publicado")).toBeTruthy();
    expect(screen.getByText("ecommerce")).toBeTruthy();
    expect(screen.getByText("7 pág.")).toBeTruthy();
    expect(screen.getByText("4820")).toBeTruthy();
    expect(screen.getByText("hace 2 h")).toBeTruthy();
  });

  it("project appearance renders the preview slot", () => {
    wrap(
      <Card
        appearance="project"
        title="Dashboard"
        preview={<div data-testid="preview">media</div>}
      />,
    );
    expect(screen.getByTestId("preview")).toBeTruthy();
  });

  it("project appearance passes axe accessibility check", async () => {
    const { container } = wrap(
      <Card
        appearance="project"
        title="Portfolio"
        statusLabel="Revisión"
        statusVariant="third"
        tags={["minimal"]}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("pending appearance forwards the task state pill", () => {
    wrap(
      <Card
        appearance="pending"
        variant="primary"
        title="Tarea"
        statusLabel="Por hacer"
        statusVariant="secondary"
      />,
    );
    expect(screen.getByText("Por hacer")).toBeTruthy();
  });

  it("pending appearance renders priority and due label", () => {
    wrap(
      <Card
        appearance="pending"
        variant="danger"
        moduleLabel="Game Engine"
        title="Revisar misión"
        description="Validar objetivos"
        priorityLabel="Alta"
        dueLabel="Vence: Hoy"
      />,
    );
    expect(screen.getByText("Revisar misión")).toBeTruthy();
    expect(screen.getByText("Alta")).toBeTruthy();
    expect(screen.getByText("Vence: Hoy")).toBeTruthy();
  });

  it("pending appearance done state swaps priority chip to Hecho", () => {
    wrap(
      <Card
        appearance="pending"
        variant="third"
        title="Aprobar contenido"
        priorityLabel="Media"
        done
      />,
    );
    expect(screen.getByText("Hecho")).toBeTruthy();
  });

  it("pending appearance check button calls onToggleDone", () => {
    const onToggleDone = vi.fn();
    wrap(
      <Card
        appearance="pending"
        variant="primary"
        title="Tarea pendiente"
        priorityLabel="Normal"
        onToggleDone={onToggleDone}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Mark as done" }));
    expect(onToggleDone).toHaveBeenCalled();
  });

  it("pending appearance passes axe accessibility check", async () => {
    const { container } = wrap(
      <Card
        appearance="pending"
        variant="danger"
        title="Revisar misión"
        priorityLabel="Alta"
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
