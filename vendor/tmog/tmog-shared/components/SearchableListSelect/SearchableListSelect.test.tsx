import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider } from "@tmog/react";
import userEvent from "@testing-library/user-event";

import { SearchableListSelect } from "./SearchableListSelect.container";

const items = [
  { value: "a", label: "Alpha", searchText: "Alpha" },
  { value: "b", label: "Beta", searchText: "Beta" },
];

function renderSelect(
  props?: Partial<ComponentProps<typeof SearchableListSelect>>,
) {
  const onChange = props?.onChange ?? vi.fn();
  render(
    <ThemeProvider>
      <SearchableListSelect
        label="Category"
        items={items}
        value="a"
        debounceMs={0}
        data-testid="cat"
        {...props}
        onChange={onChange}
      />
    </ThemeProvider>,
  );
  return { onChange };
}

describe("SearchableListSelect", () => {
  it("prefers closedDisplayLabel over the item path label when closed", () => {
    renderSelect({
      value: "b",
      closedDisplayLabel: "Short",
      items: [
        { value: "b", label: "Parent / Long name", searchText: "Long name" },
      ],
    });
    expect(screen.getByRole("combobox", { name: "Category" })).toHaveValue(
      "Short",
    );
  });

  it("shows the selected label when closed and the full list on open", async () => {
    const user = userEvent.setup();
    renderSelect();
    const input = screen.getByRole("combobox", { name: "Category" });
    expect(input).toHaveValue("Alpha");

    await user.click(input);
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Beta")).toBeInTheDocument();
  });

  it("filters by name and calls onChange", async () => {
    const user = userEvent.setup();
    const { onChange } = renderSelect();
    const input = screen.getByRole("combobox", { name: "Category" });
    await user.click(input);
    await user.type(input, "be");
    await waitFor(() => {
      expect(
        screen.queryByRole("option", { name: "Alpha" }),
      ).not.toBeInTheDocument();
    });
    await user.click(screen.getByRole("option", { name: "Beta" }));
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("can skip client-side filtering when items are pre-filtered", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ThemeProvider>
        <SearchableListSelect
          label="Category"
          items={[{ value: "only", label: "OnlyServer" }]}
          value={null}
          debounceMs={0}
          clientFilter={false}
          data-testid="server"
          onChange={onChange}
        />
      </ThemeProvider>,
    );
    const input = screen.getByRole("combobox", { name: "Category" });
    await user.click(input);
    await user.type(input, "zzz");
    expect(
      screen.getByRole("option", { name: "OnlyServer" }),
    ).toBeInTheDocument();
  });

  it("shows the empty action when nothing matches and Enter selects it", async () => {
    const user = userEvent.setup();
    const onEmpty = vi.fn();
    renderSelect({
      emptyAction: { label: "+ Add category", onSelect: onEmpty },
    });
    const input = screen.getByRole("combobox", { name: "Category" });
    await user.click(input);
    await user.type(input, "zzz");
    expect(await screen.findByTestId("cat-empty-action")).toHaveTextContent(
      "+ Add category",
    );
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onEmpty).toHaveBeenCalledWith("zzz");
  });
});
