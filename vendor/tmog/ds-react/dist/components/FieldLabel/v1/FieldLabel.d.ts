import { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';
type FieldLabelOwnProps<E extends ElementType = "p"> = {
    as?: E;
    children: ReactNode;
    className?: string;
};
export type FieldLabelProps<E extends ElementType = "p"> = FieldLabelOwnProps<E> & Omit<ComponentPropsWithoutRef<E>, keyof FieldLabelOwnProps<E>>;
export declare function FieldLabel<E extends ElementType = "p">({ as, children, className, ...props }: FieldLabelProps<E>): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=FieldLabel.d.ts.map