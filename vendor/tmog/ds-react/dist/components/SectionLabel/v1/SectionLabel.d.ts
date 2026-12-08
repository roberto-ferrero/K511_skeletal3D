import { HTMLAttributes, ReactNode } from 'react';
export type SectionLabelProps = Omit<HTMLAttributes<HTMLParagraphElement>, "children"> & {
    children: ReactNode;
};
export declare function SectionLabel({ children, className, ...props }: SectionLabelProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=SectionLabel.d.ts.map