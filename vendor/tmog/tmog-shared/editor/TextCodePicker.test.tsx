import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";

import { TextCodePicker } from "./TextCodePicker";
import type { TextCodeItem } from "./textCodes";

const sampleItem: TextCodeItem = {
  id: "1",
  kind: "channel",
  label: "#general",
  atom: "channelLink",
  attrs: { channelId: "c1", label: "general" },
  chatText: "#general",
};

function renderPicker(ui: ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>);
}

describe("TextCodePicker", () => {
  it("shows empty state when there are no items (AC4)", () => {
    renderPicker(
      <TextCodePicker
        items={[]}
        activeIndex={0}
        emptyText="No matches"
        onSelect={() => {}}
      />,
    );
    expect(screen.getByText("No matches")).toBeInTheDocument();
  });

  it("shows error state when search fails (AC4)", () => {
    renderPicker(
      <TextCodePicker
        items={[]}
        activeIndex={0}
        emptyText="No matches"
        errorText="Search failed"
        onSelect={() => {}}
      />,
    );
    expect(screen.getByText("Search failed")).toBeInTheDocument();
  });

  it("lists selectable items", () => {
    renderPicker(
      <TextCodePicker
        items={[sampleItem]}
        activeIndex={0}
        emptyText="No matches"
        onSelect={() => {}}
      />,
    );
    expect(screen.getByText("#general")).toBeInTheDocument();
  });
});
