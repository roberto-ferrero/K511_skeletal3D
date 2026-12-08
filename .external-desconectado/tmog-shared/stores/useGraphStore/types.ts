import type { Operation } from "../../operations/types";
import type { Graph } from "../../types/pageGraph";

export interface State {
  graph: Graph | null;
  undoStack: Operation[];
  redoStack: Operation[];
  canUndo: boolean;
  canRedo: boolean;
  canEdit: boolean;
}
