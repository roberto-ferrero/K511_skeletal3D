type Obj = Record<string, unknown>;

type Filter<TObject extends Obj> = (
  key: keyof TObject,
  value: TObject[typeof key],
) => boolean;

/**
 * It filters an object with method f
 * @param obj input object
 * @param f filter method - it takes the key and the value and returns wether to select it or not
 * @returns filtered object
 */
export const filterObject = <TObject extends Obj>(
  obj: TObject,
  f: Filter<TObject>,
) => {
  return Object.fromEntries(
    Object.entries(obj).filter(([key, value]) =>
      f(key, value as TObject[keyof TObject]),
    ),
  ) as Partial<TObject>;
};
