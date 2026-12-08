import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@tmog/react";

import { UserPickerModal } from "./UserPickerModal.container";

const users = [
  { id: "u1", label: "Akira Tanaka" },
  { id: "u2", label: "Yume Tanaka" },
];

describe("UserPickerModal", () => {
  it("filters the list and returns the selected ids", async () => {
    const onSave = vi.fn();
    render(
      <ThemeProvider>
        <UserPickerModal
          opened
          title="Asignar usuarios"
          description="Rol: Editor"
          searchPlaceholder="Buscar usuario…"
          saveLabel="Guardar asignación"
          emptyLabel="Sin resultados."
          users={users}
          selectedIds={["u1"]}
          onClose={vi.fn()}
          onSave={onSave}
        />
      </ThemeProvider>,
    );

    expect(
      screen.getByRole("checkbox", { name: "Akira Tanaka" }),
    ).toBeChecked();
    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText("Buscar usuario…"), "Yume");
    expect(screen.queryByText("Akira Tanaka")).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Yume Tanaka" }));
    await user.click(
      screen.getByRole("button", { name: "Guardar asignación" }),
    );
    expect(onSave).toHaveBeenCalledWith(["u1", "u2"]);
  });
});
