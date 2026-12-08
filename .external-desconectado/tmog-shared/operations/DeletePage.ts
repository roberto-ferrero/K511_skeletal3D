import type { PartialPage } from "./types";
import { Operation } from "./AbstractOperation";
import RestorePage from "./RestorePage";

import type { Graph } from "@/types/pageGraph";

type DeletePagePayload = PartialPage;

export default class DeletePage extends Operation<
  DeletePagePayload,
  RestorePage
> {
  apply(draft: Graph, snapshot: Graph) {
    if (
      !this.payload.client_id ||
      !snapshot.pages.has(this.payload.client_id)
    ) {
      return null;
    }

    // Read from snapshot to get current state
    const page = snapshot.pages.get(this.payload.client_id);
    if (!page) return null;

    // Mark page as deleted instead of removing it
    const deletedPage = { ...page, deleted: true };
    draft.pages.set(this.payload.client_id, deletedPage);
    draft.page_ids = [...draft.pages.values()]
      .filter((p) => !p.deleted)
      .map((p) => p.client_id);

    return new RestorePage({ ...this.payload });
  }

  encode() {
    return { type: "delete_page", payload: this.payload } as const;
  }

  toInversed() {
    return new RestorePage({ ...this.payload });
  }
}
