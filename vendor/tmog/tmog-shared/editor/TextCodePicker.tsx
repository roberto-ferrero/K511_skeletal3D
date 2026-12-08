import { Button, Text } from "@tmog/react";

import type { TextCodeItem } from "./textCodes";

interface Props {
  items: TextCodeItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
  emptyText: string;
  loading?: boolean;
  loadingText?: string;
  errorText?: string | null;
}

export function TextCodePicker({
  items,
  activeIndex,
  onSelect,
  emptyText,
  loading,
  loadingText,
  errorText,
}: Props) {
  return (
    <div className="bg-gray-800 border border-gray-600 rounded shadow-lg z-10 min-w-52 max-h-60 overflow-y-auto">
      {loading ? (
        <div className="px-3 py-2">
          <Text size="sm" className="opacity-60">
            {loadingText}
          </Text>
        </div>
      ) : errorText ? (
        <div className="px-3 py-2">
          <Text size="sm">{errorText}</Text>
        </div>
      ) : items.length === 0 ? (
        <div className="px-3 py-2">
          <Text size="sm" className="opacity-60">
            {emptyText}
          </Text>
        </div>
      ) : (
        items.map((item, index) => (
          <Button
            key={`${item.kind}-${item.id}`}
            variant="ghost"
            className={`w-full justify-start ${index === activeIndex ? "bg-blue-600" : ""}`}
            onMouseDown={(event) => {
              event.preventDefault();
              onSelect(index);
            }}
          >
            <span className="flex flex-col items-start">
              <Text size="sm">{item.label}</Text>
              {item.hint ? (
                <Text size="sm" className="opacity-60">
                  {item.hint}
                </Text>
              ) : null}
            </span>
          </Button>
        ))
      )}
    </div>
  );
}
