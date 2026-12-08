import { Matrix4, Matrix4Tuple } from "three";
import { useEffect, useRef } from "react";

export function useMatrix(init?: Matrix4Tuple, deps: unknown[] = []) {
  const matrix = useRef<Matrix4 | null>(null);
  useEffect(() => {
    matrix.current = new Matrix4();
    if (init) {
      matrix.current.fromArray(init);
    }
    return () => {
      matrix.current = null;
    };
  }, deps);
  return matrix;
}
