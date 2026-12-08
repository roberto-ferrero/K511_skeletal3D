import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { ActivityItem } from "./ActivityItem";

describe("ActivityItem v1", () => {
  it("renders action, subject, and time", () => {
    render(
      <ActivityItem
        action="Publicó"
        subject="Landing Cosmética"
        time="2h"
        variant="positive"
      />,
    );
    expect(screen.getByText("Publicó")).toBeTruthy();
    expect(screen.getByText("Landing Cosmética")).toBeTruthy();
    expect(screen.getByText("2h")).toBeTruthy();
  });

  it("omits the bottom border when last", () => {
    const { container } = render(
      <ActivityItem action="Archivó" subject="Hotel" time="2d" last />,
    );
    expect(container.firstElementChild?.className).not.toContain("border-b");
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <ActivityItem
        action="Subió"
        subject="Hero Background"
        time="3h"
        variant="primary"
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
