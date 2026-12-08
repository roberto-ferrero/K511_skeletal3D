/**
 * Get the current environment mode
 */
export const getEnvMode = (): string => {
  return import.meta.env.MODE;
};
