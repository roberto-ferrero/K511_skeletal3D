import { memo } from "react";
import { Badge, type BadgeProps } from "@mantine/core";

type TagBadgeProps = BadgeProps & {
  name: string;
  colorValue: string;
};

function TagBadgeImpl({ name, colorValue, ...props }: TagBadgeProps) {
  return (
    <Badge
      variant="outline"
      styles={{ root: { borderColor: colorValue, color: colorValue } }}
      {...props}
    >
      {name}
    </Badge>
  );
}

export const TagBadge = memo(TagBadgeImpl);

export default memo(TagBadgeImpl);
