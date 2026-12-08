import { MantineProviderProps } from '@mantine/core';
import { ReactNode } from 'react';
type ColorScheme = "light" | "dark";
export interface ThemeProviderProps extends Omit<MantineProviderProps, "defaultColorScheme"> {
    children: ReactNode;
    colorScheme?: ColorScheme;
}
export declare function ThemeProvider({ children, colorScheme, ...mantineProps }: ThemeProviderProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=ThemeProvider.d.ts.map