import { fireEvent, screen } from "@testing-library/react";
export function openTimelineRows() {
  for (let count = 0; count < 100; count++) {
    const button = document.querySelector<HTMLButtonElement>(
      '.k411-timeline-tree-row__disclosure[aria-expanded="false"]',
    );
    if (!button) return;
    fireEvent.click(button);
  }
}
export function activateTimelineProperty(
  object: string,
  property = "position",
) {
  fireEvent.click(
    screen.getByRole("button", { name: "Añadir propiedad a " + object }),
  );
  fireEvent.change(
    screen.getByRole("combobox", {
      name: "Seleccionar propiedad para " + object,
    }),
    { target: { value: JSON.stringify([property]) } },
  );
  openTimelineRows();
}
