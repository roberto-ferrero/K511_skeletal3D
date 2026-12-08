import { createContext, useContext } from "react";
import {
  Stepper as MantineStepper,
  type StepperProps as MantineStepperProps,
  type StepperStepProps as MantineStepperStepProps,
} from "@mantine/core";
import { Icon, type TmogIcon } from "@tmog/icons";

export type StepperVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";

export type StepperSize = "sm" | "md" | "lg";

export type StepperOrientation = "horizontal" | "vertical";

export type StepperProps = Omit<
  MantineStepperProps,
  "color" | "size" | "unstyled" | "icon" | "completedIcon" | "progressIcon"
> & {
  variant?: StepperVariant;
  size?: StepperSize;
  orientation?: StepperOrientation;
};

export type StepperStepProps = Omit<
  MantineStepperStepProps,
  "label" | "icon" | "completedIcon" | "progressIcon"
> & {
  label: string;
  icon?: TmogIcon;
  completedIcon?: TmogIcon;
  progressIcon?: TmogIcon;
};

const StepperContext = createContext<{
  variant: StepperVariant;
  size: StepperSize;
  orientation: StepperOrientation;
}>({
  variant: "primary",
  size: "md",
  orientation: "horizontal",
});

function emptyMarker() {
  return <span aria-hidden="true" />;
}

function stepMarker(name: TmogIcon | undefined) {
  return name ? (
    <Icon name={name} className={StepperStyles.icon} />
  ) : (
    emptyMarker()
  );
}

const StepperStyles = {
  root: "flex flex-col w-full",
  steps: {
    horizontal: "flex flex-row items-start w-full",
    vertical: "flex flex-col items-start w-full",
  },
  separator:
    "flex-1 h-[1.5px] bg-input-fg/20 data-[active]:bg-positive-light data-[active]:shadow-glow-positive",
  verticalSeparator:
    "flex-1 w-[1.5px] min-h-lg bg-input-fg/20 data-[active]:bg-positive-light data-[active]:shadow-glow-positive group-last:hidden",
  content: "pt-sm",
  step: {
    horizontal:
      "group flex flex-col items-center gap-sm bg-transparent border-0 p-0 font-mono cursor-pointer outline-none disabled:cursor-default",
    vertical:
      "group flex flex-row items-center gap-sm bg-transparent border-0 p-0 font-mono cursor-pointer outline-none disabled:cursor-default w-full",
  },
  stepWrapper: "flex flex-col items-center self-stretch shrink-0",
  stepIcon:
    "relative flex items-center justify-center rounded-md border-2 border-input-fg/30 bg-transparent text-input-fg/40 shrink-0 transition-colors group-hover:border-secondary-light group-hover:shadow-glow-secondary data-[completed]:bg-positive-light data-[completed]:border-positive-light data-[completed]:text-positive data-[completed]:shadow-glow-positive",
  stepCompletedIcon: "absolute inset-0 flex items-center justify-center",
  stepBody: {
    horizontal: "flex flex-col items-center gap-xxs",
    vertical: "flex flex-col items-start gap-xxs",
  },
  stepLabel:
    "font-mono font-normal text-center whitespace-nowrap text-input-fg/40 group-data-[completed]:text-positive-light",
  stepDescription:
    "font-mono font-normal text-center whitespace-nowrap text-input-fg/40 opacity-70 group-data-[completed]:text-positive-light",
  icon: "w-3.5 h-3.5",
  sizes: {
    sm: {
      stepIcon: "w-2 h-2",
      stepIconWithIcon: "w-5 h-5",
      stepLabel: "text-xs",
      stepDescription: "text-xs",
      separator: "mt-xs",
    },
    md: {
      stepIcon: "w-2.5 h-2.5",
      stepIconWithIcon: "w-5 h-5",
      stepLabel: "text-xs",
      stepDescription: "text-xs",
      separator: "mt-[4px]",
    },
    lg: {
      stepIcon: "w-3 h-3",
      stepIconWithIcon: "w-6 h-6",
      stepLabel: "text-sm",
      stepDescription: "text-xs",
      separator: "mt-[5px]",
    },
  },
  colors: {
    default: {
      progress: "data-[progress]:border-input-fg data-[progress]:text-input-fg",
      label: "group-data-[progress]:text-foreground",
      description:
        "group-data-[progress]:text-foreground group-data-[progress]:opacity-100",
      focus:
        "group-focus-visible:border-primary-light group-focus-visible:shadow-glow-primary group-hover:group-focus-visible:border-primary-light group-hover:group-focus-visible:shadow-glow-primary",
    },
    primary: {
      progress:
        "data-[progress]:border-primary data-[progress]:text-primary data-[progress]:shadow-glow-primary",
      label:
        "group-data-[progress]:text-primary group-data-[progress]:text-shadow-glow-primary",
      description:
        "group-data-[progress]:text-primary group-data-[progress]:text-shadow-glow-primary group-data-[progress]:opacity-100",
      focus:
        "group-focus-visible:border-primary-light group-focus-visible:shadow-glow-primary group-hover:group-focus-visible:border-primary-light group-hover:group-focus-visible:shadow-glow-primary",
    },
    secondary: {
      progress:
        "data-[progress]:border-secondary data-[progress]:text-secondary data-[progress]:shadow-glow-secondary",
      label:
        "group-data-[progress]:text-secondary group-data-[progress]:text-shadow-glow-secondary",
      description:
        "group-data-[progress]:text-secondary group-data-[progress]:text-shadow-glow-secondary group-data-[progress]:opacity-100",
      focus:
        "group-focus-visible:border-secondary-light group-focus-visible:shadow-glow-secondary group-hover:group-focus-visible:border-secondary-light group-hover:group-focus-visible:shadow-glow-secondary",
    },
    danger: {
      progress:
        "data-[progress]:border-danger data-[progress]:text-danger data-[progress]:shadow-glow-danger",
      label:
        "group-data-[progress]:text-danger group-data-[progress]:text-shadow-glow-danger",
      description:
        "group-data-[progress]:text-danger group-data-[progress]:text-shadow-glow-danger group-data-[progress]:opacity-100",
      focus:
        "group-focus-visible:border-danger-light group-focus-visible:shadow-glow-danger group-hover:group-focus-visible:border-danger-light group-hover:group-focus-visible:shadow-glow-danger",
    },
    positive: {
      progress:
        "data-[progress]:border-positive-light data-[progress]:text-positive-light data-[progress]:shadow-glow-positive",
      label:
        "group-data-[progress]:text-positive-light group-data-[progress]:text-shadow-glow-positive",
      description:
        "group-data-[progress]:text-positive-light group-data-[progress]:text-shadow-glow-positive group-data-[progress]:opacity-100",
      focus:
        "group-focus-visible:border-positive-light group-focus-visible:shadow-glow-positive group-hover:group-focus-visible:border-positive-light group-hover:group-focus-visible:shadow-glow-positive",
    },
    accent: {
      progress:
        "data-[progress]:border-accent data-[progress]:text-accent data-[progress]:shadow-glow-accent",
      label:
        "group-data-[progress]:text-accent group-data-[progress]:text-shadow-glow-accent",
      description:
        "group-data-[progress]:text-accent group-data-[progress]:text-shadow-glow-accent group-data-[progress]:opacity-100",
      focus:
        "group-focus-visible:border-accent-light group-focus-visible:shadow-glow-accent group-hover:group-focus-visible:border-accent-light group-hover:group-focus-visible:shadow-glow-accent",
    },
  },
};

export function Stepper({
  variant = "primary",
  size = "md",
  orientation = "horizontal",
  wrap = false,
  className,
  children,
  ...props
}: StepperProps) {
  const sizes = StepperStyles.sizes[size];

  return (
    <StepperContext.Provider value={{ variant, size, orientation }}>
      <MantineStepper
        unstyled
        orientation={orientation}
        wrap={wrap}
        icon={emptyMarker()}
        completedIcon={emptyMarker()}
        progressIcon={emptyMarker()}
        className={StepperStyles.root + (className ? ` ${className}` : "")}
        classNames={{
          steps: StepperStyles.steps[orientation],
          separator: `${StepperStyles.separator} ${sizes.separator}`,
          verticalSeparator: StepperStyles.verticalSeparator,
          stepWrapper: StepperStyles.stepWrapper,
          content: StepperStyles.content,
        }}
        {...props}
      >
        {children}
      </MantineStepper>
    </StepperContext.Provider>
  );
}

export function StepperStep({
  className,
  icon,
  completedIcon,
  progressIcon,
  ...props
}: StepperStepProps) {
  const { variant, size, orientation } = useContext(StepperContext);
  const colors = StepperStyles.colors[variant];
  const sizes = StepperStyles.sizes[size];
  const hasIcon = Boolean(icon || completedIcon || progressIcon);
  const iconSize = hasIcon ? sizes.stepIconWithIcon : sizes.stepIcon;

  return (
    <MantineStepper.Step
      icon={stepMarker(icon)}
      progressIcon={stepMarker(progressIcon ?? icon)}
      completedIcon={stepMarker(completedIcon ?? icon)}
      classNames={{
        step:
          StepperStyles.step[orientation] + (className ? ` ${className}` : ""),
        stepIcon: `${StepperStyles.stepIcon} ${iconSize} ${colors.progress} ${colors.focus}`,
        stepCompletedIcon: StepperStyles.stepCompletedIcon,
        stepBody: StepperStyles.stepBody[orientation],
        stepLabel: `${StepperStyles.stepLabel} ${sizes.stepLabel} ${colors.label}`,
        stepDescription: `${StepperStyles.stepDescription} ${sizes.stepDescription} ${colors.description}`,
      }}
      {...props}
    />
  );
}
