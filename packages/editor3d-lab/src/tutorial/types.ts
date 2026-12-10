import type { TFunction } from "i18next";
import type { TutorialTargetId } from "./targets";

/** Text that may depend on the interface language (asset names, for instance). */
export type TutorialText = string | ((t: TFunction) => string);

/**
 * Where the simulated cursor goes. `id` names a marker of the target registry;
 * `item` narrows it to the descendant whose accessible name (aria-label) or
 * visible text is exactly that text, e.g. one row of a tree.
 */
export interface TutorialTarget {
  id: TutorialTargetId;
  item?: TutorialText;
}

export type TutorialAction =
  | { kind: "click"; target: TutorialTarget }
  | { kind: "ctrlClick"; target: TutorialTarget }
  | { kind: "doubleClick"; target: TutorialTarget }
  /** Types into a field; the change is committed as the user would. */
  | {
      kind: "type";
      target: TutorialTarget;
      value: TutorialText;
      /** Presses Enter after typing, for fields that only commit on it. */
      submit?: boolean;
    }
  /** Chooses the option whose value, or else label, is `value` in a select. */
  | { kind: "select"; target: TutorialTarget; value: TutorialText }
  /** Opens the simulated file picker on a file input and chooses `file`. */
  | { kind: "pickFile"; target: TutorialTarget; file: string }
  /**
   * Turns the mouse wheel over a target (the viewport) `steps` notches:
   * positive zooms the camera out, negative in.
   */
  | { kind: "wheel"; target: TutorialTarget; steps: number }
  /** Waits until a target exists (the app finished loading something). */
  | { kind: "waitFor"; target: TutorialTarget; timeout?: number }
  /**
   * Scrolls a list from its top until `find` is rendered, with no cursor
   * or bubble: for lists that only render the rows in view.
   */
  | { kind: "scrollTo"; target: TutorialTarget; find: TutorialTarget };

export interface TutorialStep {
  /** Stable id: it names the step's text, `tutorial.<tutorial>.steps.<id>`. */
  id: string;
  /** Index of the chapter the step belongs to. */
  chapter: number;
  /** What the bubble points at while the step is explained. */
  target: TutorialTarget;
  /** What happens when the user presses Next. */
  actions: TutorialAction[];
}

export interface Tutorial {
  /** Stable id: names its texts, `tutorial.<id>.title|description|chapters`. */
  id: string;
  /** Files the tutorial loads from the Object library. */
  files: string[];
  /**
   * Actions done at once, without bubbles, before the first step (and again
   * when Previous rebuilds the steps): the starting point of a tutorial that
   * continues another one.
   */
  setup?: TutorialAction[];
  chapters: number;
  steps: TutorialStep[];
}
