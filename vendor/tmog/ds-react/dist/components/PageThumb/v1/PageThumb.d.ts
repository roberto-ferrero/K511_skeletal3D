import { HTMLAttributes, ReactNode } from 'react';
import { PanelVariant } from '../../Panel';
export type PageThumbVariant = PanelVariant;
export type PageThumbProps = HTMLAttributes<HTMLDivElement> & {
    variant?: PageThumbVariant;
    children?: ReactNode;
};
export declare function PageThumb({ variant, className, children, ...props }: PageThumbProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=PageThumb.d.ts.map