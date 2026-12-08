import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import type { ImportWarning } from "@shared/types/pageGraph";

import { ImportWarningList } from "./ImportWarningList.container";

const renderList = (warnings: ImportWarning[] | null | undefined) =>
  render(
    <MantineProvider>
      <ImportWarningList warnings={warnings} />
    </MantineProvider>,
  );

describe("ImportWarningList", () => {
  // MantineProvider itself renders into the container, so the meaningful
  // assertion is that no warning region exists.
  it.each([[[]], [undefined], [null]])(
    "renders no warning region for %p",
    (warnings) => {
      renderList(warnings as ImportWarning[] | null | undefined);
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    },
  );

  it("translates a known warning code", () => {
    renderList([{ code: "psd_not_converted" }]);

    expect(
      screen.getByText(
        "El PSD se guardó sin convertir; las capas no están disponibles.",
      ),
    ).toBeInTheDocument();
  });

  it("falls back to the server message for an unknown code", () => {
    renderList([
      { code: "some_future_code", message: "Something the front cannot name" },
    ]);

    expect(
      screen.getByText("Something the front cannot name"),
    ).toBeInTheDocument();
  });

  it("shows the raw code rather than swallowing an unknown warning", () => {
    // Silence is the failure mode this guards against (#516).
    renderList([{ code: "mystery_code" }]);

    expect(screen.getByText("mystery_code")).toBeInTheDocument();
  });

  it("renders every warning and exposes them as a status region", () => {
    renderList([
      { code: "psd_not_converted" },
      { code: "another", message: "second warning" },
    ]);

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByText("second warning")).toBeInTheDocument();
  });
});
