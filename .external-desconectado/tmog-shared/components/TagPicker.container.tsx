import { MultiSelect, type MultiSelectProps } from "@tmog/react";
import { useTags } from "@shared/api/tags";

type TagPickerProps = Omit<MultiSelectProps, "data"> & {
  resourceType?: string;
};

export function TagPicker({ resourceType, ...props }: TagPickerProps) {
  const { data: tags = [], isLoading } = useTags({ resourceType });
  return (
    <MultiSelect
      searchable
      clearable
      data={tags.map((tag) => ({ value: tag.id, label: tag.name }))}
      disabled={isLoading || props.disabled}
      {...props}
    />
  );
}
