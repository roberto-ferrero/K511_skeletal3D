import type { Factsheet, FactsheetField } from "@shared/api/drive";
import type { Graph, TextBlockMetadata } from "@shared/types/pageGraph";

type FactsheetValuesSource = Pick<Factsheet, "values" | "fields">;

/** Only text fields can be bound: numbers and nested factsheet refs are not. */
export function textFactsheetFields(
  factsheet: Pick<Factsheet, "fields"> | null | undefined,
): FactsheetField[] {
  return (factsheet?.fields ?? []).filter((field) => field.type === "text");
}

/**
 * Value bound to `key`, or `null` when the factsheet is missing, the key is
 * not a text field of this instance, or it has no value yet. `null` means the
 * caller falls back to the literal text.
 */
export function resolveFactsheetText(
  key: string,
  factsheet: FactsheetValuesSource | null | undefined,
): string | null {
  if (!factsheet) return null;
  const isTextField = textFactsheetFields(factsheet).some(
    (field) => field.key === key,
  );
  if (!isTextField) return null;
  const value = factsheet.values?.[key];
  return typeof value === "string" && value !== "" ? value : null;
}

/** Text to paint for a text block: the bound value, else its literal text. */
export function resolveBlockText(
  metadata: Pick<TextBlockMetadata, "text" | "bind">,
  factsheet: FactsheetValuesSource | null | undefined,
): string {
  if (metadata.bind?.kind === "factsheet_field") {
    const bound = resolveFactsheetText(metadata.bind.key, factsheet);
    if (bound !== null) return bound;
  }
  return metadata.text ?? "";
}

export function hasFactsheetTextBinds(graph: Pick<Graph, "blocks">): boolean {
  for (const block of graph.blocks.values()) {
    if (
      block.type === "text" &&
      !block.deleted &&
      block.metadata.bind?.kind === "factsheet_field"
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Copy of `graph` whose bound text blocks carry the resolved value in `text`,
 * so the player's scene builder and scripts read plain text. Unresolvable
 * binds keep their literal text.
 */
export function withResolvedTextBinds<T extends Pick<Graph, "blocks">>(
  graph: T,
  factsheet: FactsheetValuesSource | null | undefined,
): T {
  const blocks = new Map(graph.blocks);
  for (const [id, block] of blocks) {
    if (
      block.type !== "text" ||
      block.metadata.bind?.kind !== "factsheet_field"
    )
      continue;
    blocks.set(id, {
      ...block,
      metadata: {
        ...block.metadata,
        text: resolveBlockText(block.metadata, factsheet),
      },
    });
  }
  return { ...graph, blocks };
}
