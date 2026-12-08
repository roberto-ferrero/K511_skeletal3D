import { ReactNode } from 'react';
import { AccordionVariant } from '../../Accordion/v1/Accordion';
export type AccordionWithControlsProps = {
    value: string;
    label: ReactNode;
    controls?: ReactNode;
    children?: ReactNode;
    className?: string;
    variant?: AccordionVariant;
};
export declare function AccordionWithControls({ value, label, controls, children, className, variant, }: AccordionWithControlsProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=AccordionWithControls.d.ts.map