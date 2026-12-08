import { StepperProps as MantineStepperProps, StepperStepProps as MantineStepperStepProps } from '@mantine/core';
import { TmogIcon } from '@tmog/icons';
export type StepperVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type StepperSize = "sm" | "md" | "lg";
export type StepperOrientation = "horizontal" | "vertical";
export type StepperProps = Omit<MantineStepperProps, "color" | "size" | "unstyled" | "icon" | "completedIcon" | "progressIcon"> & {
    variant?: StepperVariant;
    size?: StepperSize;
    orientation?: StepperOrientation;
};
export type StepperStepProps = Omit<MantineStepperStepProps, "label" | "icon" | "completedIcon" | "progressIcon"> & {
    label: string;
    icon?: TmogIcon;
    completedIcon?: TmogIcon;
    progressIcon?: TmogIcon;
};
export declare function Stepper({ variant, size, orientation, wrap, className, children, ...props }: StepperProps): import("react/jsx-runtime").JSX.Element;
export declare function StepperStep({ className, icon, completedIcon, progressIcon, ...props }: StepperStepProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Stepper.d.ts.map