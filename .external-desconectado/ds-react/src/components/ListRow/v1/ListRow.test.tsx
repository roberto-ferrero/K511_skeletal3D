import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { ListRow } from "./ListRow";
import { Badge } from "../../Badge";

describe("ListRow v1", () => {
  it("renders label and trailing chip", () => {
    render(
      <ListRow
        variant="positive"
        label="Landing Cosmética Lunar"
        trailing={
          <Badge appearance="outline" variant="positive">
            Publicado
          </Badge>
        }
      />,
    );
    expect(screen.getByText("Landing Cosmética Lunar")).toBeTruthy();
    expect(screen.getByText("Publicado")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <ListRow variant="primary" label="Dashboard Analytics Pro" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
