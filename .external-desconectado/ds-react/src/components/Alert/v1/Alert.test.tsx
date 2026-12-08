import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Alert } from "./Alert";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Alert v1", () => {
  it("renders with message", () => {
    wrap(<Alert>This is an informational message.</Alert>);
    expect(screen.getByText("This is an informational message.")).toBeTruthy();
  });

  it("renders title", () => {
    wrap(<Alert title="Note">Message</Alert>);
    expect(screen.getByText("Note")).toBeTruthy();
  });

  it("all severities render without error", () => {
    const severities = ["info", "success", "warning", "error"] as const;
    for (const severity of severities) {
      const { unmount } = wrap(<Alert severity={severity}>Message</Alert>);
      expect(screen.getByText("Message")).toBeTruthy();
      unmount();
    }
  });

  it("info severity applies bg-primary class to root", () => {
    const { container } = wrap(<Alert severity="info">Message</Alert>);
    expect(container.innerHTML).toContain("bg-primary");
  });

  it("withCloseButton renders a close button", () => {
    wrap(<Alert withCloseButton>Message</Alert>);
    expect(screen.getByRole("button")).toBeTruthy();
  });

  it("onClose callback fires on close button click", async () => {
    const onClose = vi.fn();
    wrap(
      <Alert withCloseButton onClose={onClose}>
        Message
      </Alert>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClose).toHaveBeenCalled();
  });

  it("info severity renders a default icon", () => {
    const { container } = wrap(<Alert severity="info">Message</Alert>);
    expect(container.querySelector(".mantine-Alert-icon")).toBeTruthy();
  });

  it("explicit icon prop overrides the default", () => {
    wrap(
      <Alert severity="info" icon={<span data-testid="custom-icon" />}>
        Message
      </Alert>,
    );
    expect(screen.getByTestId("custom-icon")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<Alert title="Note">Message</Alert>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
