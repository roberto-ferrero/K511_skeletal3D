import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { IconRail } from "./IconRail";
import { Button } from "../../Button";

describe("IconRail v1", () => {
  it("renders nav buttons and footer label", () => {
    render(
      <IconRail
        footerLabel="Admin"
        footer={<Button appearance="icon" icon="user" aria-label="Account" />}
      >
        <Button appearance="icon" icon="folder" aria-label="Pages" active />
      </IconRail>,
    );
    expect(screen.getByRole("button", { name: "Pages" })).toBeTruthy();
    expect(screen.getByText("Admin")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Account" })).toBeTruthy();
  });

  it("renders as an aside", () => {
    const { container } = render(
      <IconRail>
        <Button appearance="icon" icon="folder" aria-label="Pages" />
      </IconRail>,
    );
    expect(container.querySelector("aside")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <IconRail>
        <Button appearance="icon" icon="folder" aria-label="Pages" />
      </IconRail>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
