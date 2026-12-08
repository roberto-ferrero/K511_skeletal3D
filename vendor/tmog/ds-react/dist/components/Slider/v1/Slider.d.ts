import { ComponentProps } from 'react';
import { ProgressVariant } from '../../Progress';
export type SliderVariant = Extract<ProgressVariant, "default" | "danger" | "positive">;
export type SliderSize = "xs" | "sm" | "md" | "lg";
export type SliderProps = Omit<ComponentProps<"div">, "onChange" | "defaultValue" | "color"> & {
    variant?: SliderVariant;
    size?: SliderSize;
    value?: number;
    defaultValue?: number;
    min?: number;
    max?: number;
    step?: number;
    disabled?: boolean;
    onChange?: (value: number) => void;
    onChangeEnd?: (value: number) => void;
    thumbLabel?: string;
};
/** Drag handle for the Progress track. The percent caption stays off unless Progress `showValue` is set. */
export declare function Slider({ variant, size, thumbLabel, className, ...props }: SliderProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Slider.d.ts.map