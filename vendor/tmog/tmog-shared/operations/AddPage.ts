import type { PartialPage } from "./types";
import { Operation } from "./AbstractOperation";
import DeletePage from "./DeletePage";

import type { Graph, Page } from "@/types/pageGraph";

export default class AddPage extends Operation<PartialPage, DeletePage> {
  // NOTE: Should we make the `name` and the `index` required instead too
  // instead of defaulting within the `apply` method?
  // The reasoning to not doing that in the first place is that any operation
  // will be applied immediately after creation, and thus it should never
  // go through to `toInversed` without actually expanding and defaulting
  // `name` and `index`.

  apply(draft: Graph, snapshot: Graph) {
    if (!this.payload.client_id) return null;

    // We expand the payload so that we can later have all the information
    // for the `DeletePage` operation and its reversed.
    // We default the `name` and the `index` based on the current number
    // of pages present in the project.
    this.payload = {
      name: `Page ${snapshot.pages.size + 1}`,
      index: snapshot.pages.size,
      ...this.payload,
    };

    draft.pages.set(this.payload.client_id, { ...this.payload } as Page);
    draft.page_ids.push(this.payload.client_id);

    return new DeletePage({ ...this.payload } as Page);
  }

  encode() {
    return { type: "add_page", payload: this.payload } as const;
  }
}
