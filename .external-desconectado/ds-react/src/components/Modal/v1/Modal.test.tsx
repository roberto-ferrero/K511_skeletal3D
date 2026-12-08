import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Modal, type ModalVariant } from "./Modal";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Modal v1", () => {
  it("renders title and children when opened", () => {
    wrap(
      <Modal opened onClose={() => {}} title="Confirm action">
        Modal body content
      </Modal>,
    );
    expect(screen.getByText("Confirm action")).toBeTruthy();
    expect(screen.getByText("Modal body content")).toBeTruthy();
  });

  it("does not render body content when closed", () => {
    wrap(
      <Modal opened={false} onClose={() => {}} title="Confirm action">
        Modal body content
      </Modal>,
    );
    expect(screen.queryByText("Modal body content")).toBeNull();
  });

  it("onClose fires when close button is clicked", async () => {
    const onClose = vi.fn();
    wrap(
      <Modal opened onClose={onClose} title="Confirm action">
        Modal body content
      </Modal>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClose).toHaveBeenCalled();
  });

  it.each([
    ["default", "border-primary/30"],
    ["primary", "border-primary/30"],
    ["secondary", "border-secondary/30"],
    ["danger", "border-danger/30"],
    ["positive", "border-positive/30"],
    ["accent", "border-accent/30"],
  ] as [ModalVariant, string][])(
    "%s variant applies %s on panel and header divider",
    (variant, borderClass) => {
      wrap(
        <Modal
          opened
          onClose={() => {}}
          variant={variant}
          title="Confirm action"
        >
          Body
        </Modal>,
      );
      const content = document.querySelector(".mantine-Modal-content");
      const header = document.querySelector(".mantine-Modal-header");
      expect(content?.className).toContain(borderClass);
      expect(header?.className).toContain("border-b");
      expect(header?.className).toContain(borderClass);
      expect(content?.className).not.toContain("border-2");
    },
  );

  it("header matches Card title-row layout without fill or accent color", () => {
    wrap(
      <Modal opened onClose={() => {}} title="Confirm action">
        Modal body content
      </Modal>,
    );
    const header = document.querySelector(".mantine-Modal-header");
    expect(header?.className).toContain("flex");
    expect(header?.className).toContain("items-center");
    expect(header?.className).toContain("gap-sm");
    expect(header?.className).toContain("px-md");
    expect(header?.className).toContain("py-lg");
    const body = document.querySelector(".mantine-Modal-body");
    expect(body?.className).toContain("py-lg");
    expect(header?.className).toContain("border-b");
    expect(header?.className).toContain("border-primary/30");
    expect(header?.className).toContain("bg-transparent");
    expect(header?.className).not.toContain("bg-background");
    expect(header?.className).not.toContain("from-");
    expect(header?.className).not.toContain("bg-gradient");

    const title = document.querySelector(".mantine-Modal-title");
    expect(title?.className).toContain("font-semibold");
    expect(title?.className).toContain("uppercase");
    expect(title?.className).toContain("tracking-widest");
    expect(title?.className).toContain("text-xs");
    expect(title?.className).toContain("text-foreground");
    expect(title?.className).not.toContain("text-primary");
    expect(title?.className).not.toContain("text-lg");
    expect(title?.className).not.toContain("font-bold");
  });

  it("panel uses Input default 1px border-primary/30", () => {
    wrap(
      <Modal opened onClose={() => {}} title="Confirm action">
        Modal body content
      </Modal>,
    );
    const content = document.querySelector(".mantine-Modal-content");
    expect(content?.className).toContain("border-primary/30");
    expect(content?.className).not.toContain("border-2");
    expect(content?.className).not.toContain("border-primary ");
  });

  it("renders header actions immediately before the close button", () => {
    wrap(
      <Modal
        opened
        onClose={() => {}}
        title="Confirm action"
        headerActions={<button type="button">More</button>}
      >
        Body
      </Modal>,
    );
    const more = screen.getByRole("button", { name: "More" });
    const close = screen.getByRole("button", { name: "Close" });
    const header = document.querySelector(".mantine-Modal-header");
    expect(header?.contains(more)).toBe(true);
    expect(header?.contains(close)).toBe(true);
    expect(
      more.compareDocumentPosition(close) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(more.parentElement?.contains(close)).toBe(true);
    expect(more.nextElementSibling?.contains(close)).toBe(true);
  });

  it("close button is a default ActionIcon with no glow", () => {
    wrap(
      <Modal opened onClose={() => {}} title="Confirm action">
        Modal body content
      </Modal>,
    );
    const close = screen.getByRole("button", { name: "Close" });
    expect(close.className).toContain("!border-transparent");
    expect(close.className).toContain("!shadow-none");
    expect(close.className).not.toContain("hover:shadow-glow-primary");
    expect(close.className).not.toContain("hover:bg-primary/15");
    expect(close.className).not.toContain("hover:text-secondary-light");
  });

  it("renders a variant icon and a footer action row", () => {
    wrap(
      <Modal
        opened
        onClose={() => {}}
        variant="danger"
        icon="triangle-alert"
        title="Eliminar rol"
        withCloseButton={false}
        actions={<button type="button">Eliminar</button>}
      >
        Body
      </Modal>,
    );
    expect(screen.getByText("Eliminar rol")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeTruthy();
    const well = document.querySelector("[data-tmog-type='round']");
    expect(well?.getAttribute("data-tmog-variant")).toBe("danger");
    expect(well?.className).toContain("bg-danger/10");
    const body = document.querySelector(".mantine-Modal-body");
    expect(body?.className).toContain("py-lg");
    expect(body?.className).not.toContain("pb-0");
  });

  it("can omit the header divider", () => {
    wrap(
      <Modal
        opened
        onClose={() => {}}
        title="Eliminar rol"
        headerDivider={false}
      >
        Body
      </Modal>,
    );
    const header = document.querySelector(".mantine-Modal-header");
    expect(header?.className).not.toContain("border-b");
  });

  it("passes axe accessibility check when opened", async () => {
    const { container } = wrap(
      <Modal opened onClose={() => {}} title="Confirm action">
        Modal body content
      </Modal>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
