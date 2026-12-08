import { Text, type TextProps } from "@mantine/core";

type DriveTagChipProps = TextProps & {
  name: string;
  borderColor: string;
};

export function DriveTagChip({
  name,
  borderColor,
  ...rest
}: DriveTagChipProps) {
  return (
    <Text
      size="xs"
      px={6}
      py={2}
      style={{ border: `1px solid ${borderColor}`, borderRadius: 4 }}
      {...rest}
    >
      {name}
    </Text>
  );
}
