import type { Tutorial } from "../types";
import { interfaz } from "./interfaz";
import { pez } from "./pez";
import { piel } from "./piel";
import { rigido } from "./rigido";
import { zorro } from "./zorro";

/** Tutorials offered in the Tutorials menu, in order. */
export const tutorials: Tutorial[] = [interfaz, rigido, piel, pez, zorro];
