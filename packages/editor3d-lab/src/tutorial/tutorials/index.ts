import type { Tutorial } from "../types";
import { arbolPiel } from "./arbolPiel";
import { conoceEditor } from "./conoceEditor";
import { piezasPersonaje } from "./piezasPersonaje";
import { pulirAnimacion } from "./pulirAnimacion";

/** Tutorials offered in the Tutorials menu, in order. */
export const tutorials: Tutorial[] = [
  conoceEditor,
  piezasPersonaje,
  pulirAnimacion,
  arbolPiel,
];
