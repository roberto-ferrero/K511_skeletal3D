type GetClickablePropsParams<T = Element> = {
  onClick?: (event: React.MouseEvent<T>) => void;
  disabled?: boolean;
};

type GetClickablePropsReturn<T = Element> = {
  onClick: (event: React.MouseEvent<T>) => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
  tabIndex: number;
  role: string;
};

/**
 * Utility function that provides accessibility-friendly click and keyboard interaction props.
 */
export function getClickableProps<T = Element>({
  onClick,
  disabled = false,
}: GetClickablePropsParams<T>): GetClickablePropsReturn<T> {
  const handleClick = (event: React.MouseEvent<T>) => {
    if (disabled) return;
    onClick?.(event);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (disabled) return;

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick?.(event as unknown as React.MouseEvent<T>);
    }
  };

  return {
    onClick: handleClick,
    onKeyDown: handleKeyDown,
    tabIndex: disabled ? -1 : 0,
    role: "button",
  };
}
