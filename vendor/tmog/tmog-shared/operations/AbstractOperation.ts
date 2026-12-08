import type { Graph } from "@/types/pageGraph";

type Maybe<T> = T | null;

// Base abstract class Operation that all operations must inherit from.
// This ensures type-safty accross certain boundaries and limits when
// dealing with the graph and related objects and applying or
// rolling back the user's actions.
export abstract class Operation<
  // `P`: Payload
  P,
  // `IO`: Inverse Operation that `apply()` method should return.
  // This allows to introduce type-safety from both sides.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  IO extends Operation<any, any>,
> {
  constructor(public payload: P) {}

  // Apply the "op" to the object graph and return the `IO` (inversed operation)
  // if the original operation can be applied in the first place.
  //
  // If an action cannot be applied it must returned a valid `NoOp`
  // instead of `null` or `undefined`, this guarantees that we don't forget
  // returning the correct result and handling it afterwards.
  //
  // For the implemention/definition of the `apply` method is highly
  // recommended that we check and return early the `NoOp` if the
  // conditions to apply the actions aren't met.
  abstract apply(draft: Graph, snapshot: Graph): Maybe<IO>;

  // How this operation should be encoded to be sent to the server
  // In order to have good type-safety within the `operations/index.ts`
  // `EncodedOperartion` type, all `encode` methods must include the
  // `as const` in their return type so that we can create the
  // union type correctly.
  abstract encode(): { type: string; payload: P };
}
