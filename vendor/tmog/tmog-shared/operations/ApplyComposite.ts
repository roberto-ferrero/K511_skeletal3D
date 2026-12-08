import { Operation } from "./AbstractOperation";
import type {
  PresentationOperation,
  ApplyCompositeEncodedPayload,
  EncodedOperation,
} from "./types";

import type { Graph } from "@/types/pageGraph";

type ApplyCompositePayload =
  | {
      operations: PresentationOperation[];
    }
  | ApplyCompositeEncodedPayload;

export default class ApplyComposite extends Operation<
  ApplyCompositePayload,
  ApplyComposite
> {
  apply(draft: Graph, snapshot: Graph) {
    const inverseOperations: PresentationOperation[] = [];

    // Apply all operations in order, collecting successful inverse operations
    for (const operation of this.payload.operations) {
      // Check if it's a PresentationOperation (has apply method)
      if ("apply" in operation && typeof operation.apply === "function") {
        const inverseOp = operation.apply(draft, snapshot);

        // Skip operations that return null (cannot be applied)
        // NOTE(gerard): are there successful operations that don't have an inverse?
        if (inverseOp !== null) {
          inverseOperations.push(inverseOp);
        }
      }
    }

    // Return composite with inverse operations in reverse order
    return new ApplyComposite({ operations: inverseOperations.reverse() });
  }

  encode(): {
    type: "apply_composite";
    payload: ApplyCompositeEncodedPayload;
  } {
    return {
      type: "apply_composite" as const,
      payload: {
        operations: this.payload.operations.map((op) =>
          "encode" in op && typeof op.encode === "function"
            ? op.encode()
            : (op as EncodedOperation),
        ),
      },
    };
  }
}
