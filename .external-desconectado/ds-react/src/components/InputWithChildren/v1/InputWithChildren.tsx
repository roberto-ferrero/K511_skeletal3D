import { useState, type ReactElement, type ReactNode } from "react";
import { Collapse } from "@mantine/core";
import { Icon } from "@tmog/icons";
import { SimpleGrid } from "../../SimpleGrid/v1";

export type InputWithChildrenSize = "xs" | "sm" | "md" | "lg";

export type InputWithChildrenProps<
  P extends { hideLabel?: boolean; size?: InputWithChildrenSize },
> = {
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

const InputWithChildrenStyles = {
  toggle:
    "group/toggle w-full inline-flex items-center justify-between gap-xs cursor-pointer outline-0",
  label:
    "min-w-0 font-sans font-normal uppercase tracking-widest text-foreground/70 group-hover/toggle:text-secondary-light group-hover/toggle:text-shadow-glow-secondary group-focus-within/input-with-children:!text-primary-light group-focus-within/input-with-children:!text-shadow-glow-primary group-hover/toggle:group-focus-within/input-with-children:!text-secondary-light group-hover/toggle:group-focus-within/input-with-children:!text-shadow-glow-secondary",
  icon: "shrink-0 text-foreground/40 transition-transform group-hover/toggle:text-secondary-light group-hover/toggle:text-shadow-glow-secondary group-hover/toggle:drop-shadow-glow-secondary group-focus-within/input-with-children:!text-primary-light group-focus-within/input-with-children:!text-shadow-glow-primary group-focus-within/input-with-children:!drop-shadow-glow-primary group-hover/toggle:group-focus-within/input-with-children:!text-secondary-light group-hover/toggle:group-focus-within/input-with-children:!text-shadow-glow-secondary group-hover/toggle:group-focus-within/input-with-children:!drop-shadow-glow-secondary",
  sizes: {
    xs: { label: "text-xs pb-xxs", icon: "w-4 h-4" },
    sm: { label: "text-xs pb-xxs", icon: "w-4 h-4" },
    md: { label: "text-sm pb-xxs", icon: "w-5 h-5" },
    lg: { label: "text-sm pb-xs", icon: "w-6 h-6" },
  },
};

export function InputWithChildren<
  P extends { hideLabel?: boolean; size?: InputWithChildrenSize },
>({
  label,
  parentInput,
  children,
  cols = 2,
  defaultExpanded = false,
  onExpandedChange,
}: InputWithChildrenProps<P>) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  // Mirrors the DS-wide default every field component falls back to when
  // `size` is unset, so the drawn label always matches parentInput's real
  // resolved size (not just whatever InputWithChildren guesses).
  const size = parentInput.props.size ?? "md";
  const sizeStyles = InputWithChildrenStyles.sizes[size];

  const toggleExpanded = () => {
    // Read the next state outside the updater and notify from here rather
    // than inside it — React may invoke a state updater more than once per
    // commit (e.g. Strict Mode), and `onExpandedChange` must fire exactly
    // once per real toggle.
    const next = !expanded;
    setExpanded(next);
    onExpandedChange?.(next);
  };

  return (
    <div className="group/input-with-children">
      <div className="flex flex-col gap-xs">
        <span
          className={InputWithChildrenStyles.toggle}
          role="button"
          tabIndex={0}
          aria-expanded={expanded}
          aria-label={`Toggle ${label}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleExpanded();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggleExpanded();
            }
          }}
        >
          <span
            className={`${InputWithChildrenStyles.label} ${sizeStyles.label}`}
          >
            {label}
          </span>
          <Icon
            name="plus"
            className={`${InputWithChildrenStyles.icon} ${sizeStyles.icon}${expanded ? " rotate-45" : ""}`}
          />
        </span>
        <div className="w-full min-w-0">{parentInput}</div>
      </div>
      <Collapse in={expanded} className="w-full">
        <div className="w-full mt-lg border-b pb-lg border-foreground/40">
          <SimpleGrid cols={cols} spacing="xxs">
            {children as ReactNode}
          </SimpleGrid>
        </div>
      </Collapse>
    </div>
  );
}
