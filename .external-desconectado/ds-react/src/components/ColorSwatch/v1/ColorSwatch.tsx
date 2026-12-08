import {
  ColorSwatch as MantineColorSwatch,
  type ColorSwatchProps as MantineColorSwatchProps,
} from "@mantine/core";
import styles from "./ColorSwatch.module.css";

export type ColorSwatchSize = "xs" | "sm" | "md" | "lg";

export type ColorSwatchProps = Omit<MantineColorSwatchProps, "size"> & {
  size?: ColorSwatchSize;
};

const ColorSwatchStyles = {
  root: "border border-foreground/20",
  sizes: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 32,
  },
};

export function ColorSwatch({ size = "md", ...props }: ColorSwatchProps) {
  return (
    <MantineColorSwatch
      size={ColorSwatchStyles.sizes[size]}
      classNames={{
        root: `${styles.root} ${ColorSwatchStyles.root}`,
      }}
      {...props}
    />
  );
}
