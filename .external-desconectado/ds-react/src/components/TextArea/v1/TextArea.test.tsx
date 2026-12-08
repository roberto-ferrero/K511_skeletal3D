import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { TextArea } from "./TextArea";
import React, { createRef } from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("TextArea v1", () => {
  it("renders with label", () => {
    wrap(<TextArea label="Bio" />);
    expect(screen.getByText("Bio")).toBeTruthy();
  });

  it("renders a multiline field", () => {
    wrap(<TextArea label="Bio" defaultValue={"Line 1\nLine 2"} />);
    const input = screen.getByRole("textbox") as HTMLTextAreaElement;
    expect(input.tagName).toBe("TEXTAREA");
    expect(input.value).toBe("Line 1\nLine 2");
  });

  it("renders description text", () => {
    wrap(<TextArea label="Bio" description="Tell us about yourself." />);
    expect(screen.getByText("Tell us about yourself.")).toBeTruthy();
  });

  it("placeholder appears on the textarea element", () => {
    wrap(<TextArea label="Bio" placeholder="I am a..." />);
    expect(screen.getByPlaceholderText("I am a...")).toBeTruthy();
  });

  it("error string renders in the error slot", () => {
    wrap(<TextArea label="Bio" error="This field is required." />);
    expect(screen.getByText("This field is required.")).toBeTruthy();
  });

  it("disabled makes the textarea element disabled", () => {
    wrap(<TextArea label="Bio" disabled />);
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).disabled).toBe(
      true,
    );
  });

  it("wrapper has data-[disabled]:opacity-30 class when disabled", () => {
    const { container } = wrap(<TextArea label="Bio" disabled />);
    const wrapper = container.querySelector(".mantine-Textarea-wrapper");
    expect(wrapper?.className).toContain("data-[disabled]:opacity-30");
  });

  it("wrapper uses items-start alignment", () => {
    const { container } = wrap(<TextArea label="Bio" />);
    const wrapper = container.querySelector(".mantine-Textarea-wrapper");
    expect(wrapper?.className).toContain("items-start");
  });

  it("disabled does not add pointer-events-none to the root", () => {
    const { container } = wrap(<TextArea label="Bio" disabled />);
    const root = container.querySelector(".mantine-Textarea-root");
    expect(root?.className).not.toContain("pointer-events-none");
  });

  it("renders all 3 variants without error", () => {
    const variants = ["default", "danger", "positive"] as const;
    for (const variant of variants) {
      const { unmount } = wrap(<TextArea label="Bio" variant={variant} />);
      expect(screen.getByText("Bio")).toBeTruthy();
      unmount();
    }
  });

  it("error state sets danger activeVariant class on root", () => {
    const { container } = wrap(<TextArea label="Bio" error="Required" />);
    const root = container.querySelector(".mantine-Textarea-root");
    expect(root?.className).toContain("danger");
  });

  it("error wrapper uses danger border and glow", () => {
    const { container } = wrap(<TextArea label="Bio" error="Required" />);
    const wrapper = container.querySelector(".mantine-Textarea-wrapper");
    expect(wrapper?.className).toContain("border-danger/75");
    expect(wrapper?.className).toContain("shadow-glow-danger");
  });

  it("variant=danger without error sets aria-invalid on textarea", () => {
    const { container } = wrap(<TextArea label="Bio" variant="danger" />);
    const input = container.querySelector(".mantine-Textarea-input");
    expect(input?.getAttribute("aria-invalid")).toBe("true");
  });

  it("variant=positive with error resolves to danger", () => {
    const { container } = wrap(
      <TextArea label="Bio" variant="positive" error="Required" />,
    );
    const wrapper = container.querySelector(".mantine-Textarea-wrapper");
    expect(wrapper?.className).toContain("border-danger/75");
    expect(wrapper?.className).not.toContain("border-positive");
  });

  it("default wrapper matches Input chrome without secondary hover", () => {
    const { container } = wrap(<TextArea label="Bio" />);
    const wrapper = container.querySelector(".mantine-Textarea-wrapper");
    expect(wrapper?.className).toContain("rounded-lg");
    expect(wrapper?.className).toContain("bg-ground/80");
    expect(wrapper?.className).toContain("backdrop-blur-[10px]");
    expect(wrapper?.className).toContain("border-primary/30");
    expect(wrapper?.className).toContain("data-[disabled]:opacity-30");
    expect(wrapper?.className).not.toContain("group-hover:border-secondary");
    expect(wrapper?.className).not.toContain("hover:border-secondary");
    expect(wrapper?.className).not.toContain("rounded-md");
    expect(wrapper?.className).not.toContain("bg-input");
    expect(wrapper?.className).not.toContain("border-2");
  });

  it("positive wrapper uses positive border", () => {
    const { container } = wrap(<TextArea label="Bio" variant="positive" />);
    const wrapper = container.querySelector(".mantine-Textarea-wrapper");
    expect(wrapper?.className).toContain("border-positive/70");
  });

  it("description slot uses muted primary color without italic", () => {
    const { container } = wrap(<TextArea label="Bio" description="Hint" />);
    const description = container.querySelector(
      ".mantine-Textarea-description",
    );
    expect(description?.className).toContain("text-foreground/70");
    expect(description?.className).not.toContain("italic");
  });

  it("error slot uses danger color without italic", () => {
    const { container } = wrap(<TextArea label="Bio" error="Required" />);
    const error = container.querySelector(".mantine-Textarea-error");
    expect(error?.className).toContain("text-danger");
    expect(error?.className).not.toContain("italic");
  });

  it("label is uppercase tracking-widest without italic", () => {
    const { container } = wrap(<TextArea label="Bio" />);
    const label = container.querySelector(".mantine-Textarea-label");
    expect(label?.className).toContain("uppercase");
    expect(label?.className).toContain("tracking-widest");
    expect(label?.className).toContain("font-sans");
    expect(label?.className).toContain("text-sm");
    expect(label?.className).not.toContain("italic");
  });

  it("input uses font-sans text-sm and non-italic placeholder", () => {
    const { container } = wrap(<TextArea label="Bio" />);
    const input = container.querySelector(".mantine-Textarea-input");
    expect(input?.className).toContain("font-sans");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("text-foreground");
    expect(input?.className).toContain("not-italic");
    expect(input?.className).toContain("placeholder:not-italic");
    expect(input?.className).toContain("outline-0");
    expect(input?.className).toContain("min-h-[3lh]");
    expect(input?.className).toContain("resize-y");
    expect(input?.className.split(/\s+/)).not.toContain("outline");
  });

  it("required marks the textarea as required", () => {
    wrap(<TextArea label="Bio" required />);
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).required).toBe(
      true,
    );
  });

  it("xs size sets text-sm and leading-md on the input", () => {
    const { container } = wrap(<TextArea label="Bio" size="xs" />);
    const input = container.querySelector(".mantine-Textarea-input");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("leading-md");
  });

  it("md size uses Input horizontal padding", () => {
    const { container } = wrap(<TextArea label="Bio" />);
    const wrapper = container.querySelector(".mantine-Textarea-wrapper");
    expect(wrapper?.className).toContain("px-sm");
    expect(wrapper?.className).toContain("py-xs");
  });

  it("no section element renders (no icon slot)", () => {
    const { container } = wrap(<TextArea label="Bio" />);
    expect(container.querySelector(".mantine-Textarea-section")).toBeNull();
  });

  it("forwards autosize, minRows, and maxRows", () => {
    const { container } = wrap(
      <TextArea label="Bio" autosize minRows={2} maxRows={6} />,
    );
    const input = container.querySelector(
      ".mantine-Textarea-input",
    ) as HTMLTextAreaElement;
    expect(input.rows).toBe(2);
  });

  it("hideLabel adds sr-only to label", () => {
    const { container } = wrap(<TextArea label="Bio" hideLabel />);
    const label = container.querySelector(".mantine-Textarea-label");
    expect(label?.className).toContain("sr-only");
  });

  it("forwards ref to underlying <textarea>", () => {
    const ref = createRef<HTMLTextAreaElement>();
    const { container } = wrap(<TextArea label="Bio" ref={ref} />);
    const input = container.querySelector(
      ".mantine-Textarea-input",
    ) as HTMLTextAreaElement;
    expect(ref.current).toBe(input);
  });

  it("form submission test — write to field and verify payload captured", async () => {
    const user = userEvent.setup();
    let submitted = "";
    const { container } = render(
      <MantineProvider>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitted = (
              e.currentTarget.elements.namedItem("bio") as HTMLTextAreaElement
            ).value;
          }}
        >
          <TextArea label="Bio" name="bio" />
          <button type="submit">Submit</button>
        </form>
      </MantineProvider>,
    );
    const textarea = container.querySelector("textarea")!;
    await user.click(textarea);
    await user.type(textarea, "Hello world");
    await user.click(screen.getByRole("button", { name: "Submit" }));
    expect(submitted).toBe("Hello world");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<TextArea label="Bio" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
