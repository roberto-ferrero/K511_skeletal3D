import { InputBaseProps as MantineInputBaseProps } from '@mantine/core';
import { IMaskInputProps } from 'react-imask';
export type MaskInputVariant = "default" | "danger" | "positive";
export type MaskInputSize = "xs" | "sm" | "md" | "lg";
export type MaskInputType = "default" | "transparent";
type IMaskProps = IMaskInputProps<HTMLInputElement>;
export type MaskInputProps = Omit<MantineInputBaseProps, "size" | "variant" | "color" | "component" | "leftSection"> & Pick<IMaskProps, "mask" | "onAccept" | "onComplete" | "unmask" | "value"> & {
    variant?: MaskInputVariant;
    size?: MaskInputSize;
    maskInputType?: MaskInputType;
    icon?: string;
};
export declare function MaskInput({ size, variant, maskInputType, error, icon, disabled, ...props }: MaskInputProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=MaskInput.d.ts.map