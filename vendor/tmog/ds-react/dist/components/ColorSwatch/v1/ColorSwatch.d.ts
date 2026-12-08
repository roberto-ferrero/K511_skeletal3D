import { ColorSwatchProps as MantineColorSwatchProps } from '@mantine/core';
export type ColorSwatchSize = "xs" | "sm" | "md" | "lg";
export type ColorSwatchProps = Omit<MantineColorSwatchProps, "size"> & {
    size?: ColorSwatchSize;
};
export declare function ColorSwatch({ size, ...props }: ColorSwatchProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=ColorSwatch.d.ts.map