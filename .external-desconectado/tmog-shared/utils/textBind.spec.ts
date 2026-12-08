import { describe, expect, it } from "vitest";
import type { Factsheet, FactsheetField } from "@shared/api/drive";
import type { Block, Graph } from "@shared/types/pageGraph";

import {
  hasFactsheetTextBinds,
  resolveBlockText,
  textFactsheetFields,
  withResolvedTextBinds,
} from "./textBind";

const field = (
  key: string,
  type: FactsheetField["type"] | "factsheet",
): FactsheetField =>
  ({
    id: `field-${key}`,
    key,
    label: key,
    type,
    required: false,
    position: 0,
  }) as FactsheetField;

const factsheet: Pick<Factsheet, "values" | "fields"> = {
  fields: [
    field("titulo", "text"),
    field("precio", "number"),
    field("consola", "factsheet"),
    field("subtitulo", "text"),
  ],
  values: {
    titulo: "Hollow Knight",
    precio: 15,
    consola: "8b1c4b0e-2f8a-4a4e-9a0f-1d2c3b4a5e6f",
    subtitulo: null,
  },
};

const textBlock = (
  metadata: Partial<Extract<Block, { type: "text" }>["metadata"]>,
  id = "text-1",
): Block =>
  ({
    client_id: id,
    name: id,
    type: "text",
    metadata: { matrix: [], text: "Literal", ...metadata },
  }) as Block;

describe("textFactsheetFields", () => {
  it("keeps only text fields", () => {
    expect(textFactsheetFields(factsheet).map((f) => f.key)).toEqual([
      "titulo",
      "subtitulo",
    ]);
  });

  it("returns no fields without a factsheet", () => {
    expect(textFactsheetFields(null)).toEqual([]);
  });
});

describe("resolveBlockText", () => {
  it("uses the literal text when there is no bind", () => {
    expect(resolveBlockText({ text: "Hola" }, factsheet)).toBe("Hola");
  });

  it("uses the literal text for a literal bind", () => {
    expect(
      resolveBlockText(
        { text: "Hola", bind: { kind: "literal", value: "Hola" } },
        factsheet,
      ),
    ).toBe("Hola");
  });

  it("paints values[key] for a factsheet text field", () => {
    expect(
      resolveBlockText(
        { text: "Hola", bind: { kind: "factsheet_field", key: "titulo" } },
        factsheet,
      ),
    ).toBe("Hollow Knight");
  });

  it.each([
    ["no factsheet", "titulo", null],
    ["a missing key", "inexistente", factsheet],
    ["a key without value", "subtitulo", factsheet],
    ["a number field", "precio", factsheet],
    ["a nested factsheet field (never the UUID)", "consola", factsheet],
  ])("falls back to the literal text with %s", (_case, key, source) => {
    expect(
      resolveBlockText(
        { text: "Respaldo", bind: { kind: "factsheet_field", key } },
        source,
      ),
    ).toBe("Respaldo");
  });
});

describe("withResolvedTextBinds", () => {
  const graphWith = (...blocks: Block[]) =>
    ({
      blocks: new Map(blocks.map((block) => [block.client_id, block])),
    }) as Pick<Graph, "blocks">;

  it("detects whether any live text block is bound to the factsheet", () => {
    expect(hasFactsheetTextBinds(graphWith(textBlock({})))).toBe(false);
    expect(
      hasFactsheetTextBinds(
        graphWith(
          textBlock({ bind: { kind: "factsheet_field", key: "titulo" } }),
        ),
      ),
    ).toBe(true);
  });

  it("writes the resolved value into text without mutating the source", () => {
    const bound = textBlock({
      bind: { kind: "factsheet_field", key: "titulo" },
    });
    const literal = textBlock({ text: "Fijo" }, "text-2");
    const graph = graphWith(bound, literal);

    const resolved = withResolvedTextBinds(graph, factsheet);

    const resolvedBound = resolved.blocks.get("text-1");
    expect(resolvedBound?.type === "text" && resolvedBound.metadata.text).toBe(
      "Hollow Knight",
    );
    expect(resolved.blocks.get("text-2")).toBe(literal);
    expect(bound.type === "text" && bound.metadata.text).toBe("Literal");
  });
});
