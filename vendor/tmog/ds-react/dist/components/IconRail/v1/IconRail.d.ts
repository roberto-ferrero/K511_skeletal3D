import { HTMLAttributes, ReactNode } from 'react';
import { PanelVariant } from '../../Panel';
export type IconRailVariant = PanelVariant;
export type IconRailProps = HTMLAttributes<HTMLElement> & {
    variant?: IconRailVariant;
    /** Main vertical rail buttons. */
    children: ReactNode;
    /** Optional footer cluster (e.g. account / settings buttons). */
    footer?: ReactNode;
    /** Tiny mono label above the footer cluster. */
    footerLabel?: ReactNode;
};
export declare function IconRail({ variant, children, footer, footerLabel, className, ...props }: IconRailProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=IconRail.d.ts.map