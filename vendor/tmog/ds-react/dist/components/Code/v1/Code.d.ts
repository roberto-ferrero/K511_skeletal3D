import { HTMLAttributes } from 'react';
export type CodeProps = Omit<HTMLAttributes<HTMLElement>, "color"> & {
    block?: boolean;
    className?: string;
};
export declare function Code({ block, className, children, ...props }: CodeProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Code.d.ts.map