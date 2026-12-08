import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Tabs, TabsList, TabsTab, TabsPanel } from "./Tabs";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

function TestTabs({
  variant,
}: {
  variant?:
    | "default"
    | "primary"
    | "secondary"
    | "danger"
    | "positive"
    | "accent"
    | "third";
}) {
  return (
    <Tabs defaultValue="tab1" variant={variant}>
      <TabsList>
        <TabsTab value="tab1">Tab One</TabsTab>
        <TabsTab value="tab2">Tab Two</TabsTab>
        <TabsTab value="tab3">Tab Three</TabsTab>
      </TabsList>
      <TabsPanel value="tab1">Panel One</TabsPanel>
      <TabsPanel value="tab2">Panel Two</TabsPanel>
      <TabsPanel value="tab3">Panel Three</TabsPanel>
    </Tabs>
  );
}

describe("Tabs v1", () => {
  it("renders tabs list", () => {
    wrap(<TestTabs />);
    expect(screen.getByText("Tab One")).toBeTruthy();
    expect(screen.getByText("Tab Two")).toBeTruthy();
    expect(screen.getByText("Tab Three")).toBeTruthy();
  });

  it("default tab panel is visible", () => {
    wrap(<TestTabs />);
    expect(screen.getByText("Panel One")).toBeTruthy();
  });

  it("clicking a tab makes its panel visible", () => {
    wrap(<TestTabs />);
    fireEvent.click(screen.getByText("Tab Two"));
    expect(screen.getByText("Panel Two")).toBeTruthy();
  });

  it("renders all variants without error", () => {
    const variants = [
      "default",
      "primary",
      "secondary",
      "danger",
      "positive",
      "accent",
      "third",
    ] as const;
    for (const variant of variants) {
      const { unmount } = wrap(<TestTabs variant={variant} />);
      expect(screen.getByText("Tab One")).toBeTruthy();
      unmount();
    }
  });

  it("default (primary) variant applies border-primary/15 on list", () => {
    const { container } = wrap(<TestTabs />);
    const list = container.querySelector(".mantine-Tabs-list");
    expect(list?.className).toContain("border-primary/15");
  });

  it("danger variant applies border-danger/15 on list", () => {
    const { container } = wrap(<TestTabs variant="danger" />);
    const list = container.querySelector(".mantine-Tabs-list");
    expect(list?.className).toContain("border-danger/15");
  });

  it("primary variant applies border-primary/15 on list", () => {
    const { container } = wrap(<TestTabs variant="primary" />);
    const list = container.querySelector(".mantine-Tabs-list");
    expect(list?.className).toContain("border-primary/15");
  });

  it("tab uses overline typography tokens", () => {
    const { container } = wrap(<TestTabs />);
    const tab = container.querySelector(".mantine-Tabs-tab");
    expect(tab?.className).toContain("uppercase");
    expect(tab?.className).toContain("tracking-ultra");
    expect(tab?.className).toContain("text-2xs");
    expect(tab?.className).toContain("font-sans");
  });

  it("active tab uses primary color classes without secondary hover", () => {
    const { container } = wrap(<TestTabs variant="primary" />);
    const tab = container.querySelector(".mantine-Tabs-tab");
    expect(tab?.className).toContain("data-[active]:text-primary");
    expect(tab?.className).toContain("data-[active]:border-primary");
    expect(tab?.className).not.toContain("secondary");
  });

  it("renders flex wrapper and accepts icon prop without error", () => {
    const { container } = wrap(
      <Tabs defaultValue="tab1">
        <TabsList>
          <TabsTab value="tab1" icon="star">
            With Icon
          </TabsTab>
        </TabsList>
      </Tabs>,
    );
    const tab = container.querySelector(".mantine-Tabs-tab");
    expect(tab?.querySelector(".flex.items-center")).toBeTruthy();
    expect(screen.getByText("With Icon")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<TestTabs />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
