import type { PartialPage } from "./types";
import { Operation } from "./AbstractOperation";
import DeletePage from "./DeletePage";

import type { Graph } from "@/types/pageGraph";

type RestorePagePayload = PartialPage;

export default class RestorePage extends Operation<
  RestorePagePayload,
  DeletePage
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
    if (!page || !page.deleted) return null;

    // Restore page by removing deleted flag
    const restoredPage = { ...page };
    delete restoredPage.deleted;
    draft.pages.set(this.payload.client_id, restoredPage);
    draft.page_ids = [...draft.pages.values()]
      .filter((p) => !p.deleted)
      .map((p) => p.client_id);

    return new DeletePage({ ...this.payload });
  }

  encode() {
    return { type: "restore_page", payload: this.payload } as const;
  }

  toInversed() {
    return new DeletePage({ ...this.payload });
  }
}
