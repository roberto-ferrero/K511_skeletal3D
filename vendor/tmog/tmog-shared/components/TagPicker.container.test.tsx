import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";

import { TagPicker } from "./TagPicker.container";

const mockUseTags = vi.fn();

vi.mock("@shared/api/tags", () => ({
  useTags: (params: unknown) => mockUseTags(params),
}));

function wrap(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>);
}

describe("TagPicker", () => {
  beforeEach(() => {
    mockUseTags.mockReturnValue({
      data: [
        { id: "tag-a", name: "Alpha", color: "#000", is_system: true },
        { id: "tag-b", name: "Beta", color: "#fff", is_system: false },
      ],
      isLoading: false,
    });
  });

  it("loads the full tag catalogue without resource_type filter", () => {
    wrap(<TagPicker label="Tags" value={[]} onChange={vi.fn()} />);
    expect(mockUseTags).toHaveBeenCalledWith({});
    expect(screen.getByText("Tags")).toBeInTheDocument();
  });

  it("forwards resourceType when provided", () => {
    wrap(
      <TagPicker
        label="Tags"
        resourceType="board"
        value={[]}
        onChange={vi.fn()}
      />,
    );
    expect(mockUseTags).toHaveBeenCalledWith({ resourceType: "board" });
  });
});
