import type { Tutorial } from "../types";
import { conoceEditor } from "./conoceEditor";
import { piezasPersonaje } from "./piezasPersonaje";

/** Tutorials offered in the Tutorials menu, in order. */
export const tutorials: Tutorial[] = [conoceEditor, piezasPersonaje];
