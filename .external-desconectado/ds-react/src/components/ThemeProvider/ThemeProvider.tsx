import { MantineProvider, type MantineProviderProps } from "@mantine/core";
import { allCssVars } from "@tmog/tokens";
import { type ReactNode, useEffect } from "react";

type ColorScheme = "light" | "dark";

export interface ThemeProviderProps extends Omit<
  MantineProviderProps,
  "defaultColorScheme"
> {
  children: ReactNode;
  colorScheme?: ColorScheme;
}

export function ThemeProvider({
  children,
  colorScheme = "dark",
  ...mantineProps
}: ThemeProviderProps) {
  useEffect(() => {
    const root = document.documentElement;
    const entries = Object.entries(allCssVars);
    entries.forEach(([key, value]) => root.style.setProperty(key, value));
    return () => entries.forEach(([key]) => root.style.removeProperty(key));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("scheme-dark", colorScheme === "dark");
    return () => root.classList.remove("scheme-dark");
  }, [colorScheme]);

  return (
    <MantineProvider forceColorScheme={colorScheme} {...mantineProps}>
      {children}
    </MantineProvider>
  );
}
