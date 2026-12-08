import type { PartialPage } from "./types";
import { Operation } from "./AbstractOperation";

import type { Graph, Page } from "@/types/pageGraph";

export default class UpdatePage extends Operation<PartialPage, UpdatePage> {
  apply(draft: Graph, snapshot: Graph) {
    // Read from snapshot to get current state for inverse operation
    const page = snapshot.pages.get(this.payload.client_id);

    if (!page) return null;

    // Capture original values for the inverse operation
    const originalPageValues: PartialPage = { client_id: page.client_id };
    for (const key of Object.keys(this.payload) as (keyof Page)[]) {
      if (key in page) {
        (originalPageValues as Record<string, unknown>)[key] = page[key];
      }
    }

    // Get the draft page to mutate
    const draftPage = draft.pages.get(this.payload.client_id);
    if (!draftPage) return null;

    // Mutate the original `page` object within the graph
    // This shouldn't trigger Vue's reactivity for every field being applied
    // since Vue tries to batch state updates happening within the same event loop.
    //
    // One thing to consider though, is that it's possible that if all of a sudden we
    // have a new field in the `this.payload` which is not part of the `page` originally
    // it might not trigger, if that happens then change this code for:
    // ```
    // graph.pages.set(page.client_id, Object.assign({}, page, this.payload))
    // ```
    // The above will replace the whole object and trigger Vue's reactivity system.
    Object.assign(draftPage, this.payload);

    return new UpdatePage(originalPageValues);
  }

  encode() {
    return { type: "update_page", payload: this.payload } as const;
  }
}
