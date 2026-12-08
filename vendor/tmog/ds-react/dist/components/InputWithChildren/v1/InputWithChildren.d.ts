import { ReactElement } from 'react';
export type InputWithChildrenSize = "xs" | "sm" | "md" | "lg";
export type InputWithChildrenProps<P extends {
    hideLabel?: boolean;
    size?: InputWithChildrenSize;
}> = {
    label: string;
    /** The always-visible field. Consumers must set `hideLabel` on it — this
     * component draws the visible label itself, above it. */
    parentInput: ReactElement<P>;
    /** Same-type fields revealed by the "+" toggle. */
    children: ReactElement<P> | ReactElement<P>[];
    /** Grid columns for the revealed children. @default 2 */
    cols?: number;
    /**
     * Initial expanded state (uncontrolled). This component never persists
     * or derives it — a consumer that needs the group to come back up open
     * (e.g. because its stored data is already in the "expanded" shape)
     * computes that itself and passes it in. @default false
     */
    defaultExpanded?: boolean;
    /**
     * Open/close lifecycle hook, called with the new state every time the
     * user toggles the panel (click, Enter or Space) — never on mount, and
     * never as a result of a `defaultExpanded` change.
     *
     * This component owns nothing beyond the open/close shell: it neither
     * inspects nor resets any value. A consumer building "connected"
     * parent/child semantics on top (composer's Padding/Margin, where
     * opening rewrites storage from shorthand to longhands and closing
     * rewrites it back) implements all of that here.
     */
    onExpandedChange?: (expanded: boolean) => void;
};
export declare function InputWithChildren<P extends {
    hideLabel?: boolean;
    size?: InputWithChildrenSize;
}>({ label, parentInput, children, cols, defaultExpanded, onExpandedChange, }: InputWithChildrenProps<P>): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=InputWithChildren.d.ts.map