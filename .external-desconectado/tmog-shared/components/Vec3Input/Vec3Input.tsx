import { Stack, Text, Group } from "@mantine/core";
import { NumberInput } from "@tmog/react";

import { Vec3 } from "../../types/math";

import styles from "./Vec3Input.module.css";

type Vec3InputProps = {
  label: string;
  value: Vec3;
  onChange: (value: Vec3, axis: keyof Vec3) => void;
  onApply?: () => void;
  labelPosition?: "left" | "right";
  disabled?: Partial<Record<keyof Vec3, boolean>>;
  disabledReason?: string;
};

export function Vec3Input({
  label,
  value,
  onChange,
  onApply,
  labelPosition = "left",
  disabled,
  disabledReason,
}: Vec3InputProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    }
  };

  const content = (
    <Group gap="xs" grow>
      <Group gap="xs" wrap="nowrap">
        <Text size="xs" c="dimmed" className={styles.label}>
          X
        </Text>
        <NumberInput
          aria-label={`${label} X`}
          disabled={disabled?.x}
          title={disabled?.x ? disabledReason : undefined}
          value={value.x}
          onChange={(val) => onChange({ ...value, x: Number(val) }, "x")}
          onBlur={onApply}
          onKeyDown={handleKeyDown}
          decimalScale={3}
          fixedDecimalScale={false}
          step={0.1}
          size="sm"
          hideControls
          className={styles.input}
        />
      </Group>
      <Group gap="xs" wrap="nowrap">
        <Text size="xs" c="dimmed" className={styles.label}>
          Y
        </Text>
        <NumberInput
          aria-label={`${label} Y`}
          disabled={disabled?.y}
          title={disabled?.y ? disabledReason : undefined}
          value={value.y}
          onChange={(val) => onChange({ ...value, y: Number(val) }, "y")}
          onBlur={onApply}
          onKeyDown={handleKeyDown}
          decimalScale={3}
          fixedDecimalScale={false}
          step={0.1}
          size="sm"
          hideControls
          className={styles.input}
        />
      </Group>
      <Group gap="xs" wrap="nowrap">
        <Text size="xs" c="dimmed" className={styles.label}>
          Z
        </Text>
        <NumberInput
          aria-label={`${label} Z`}
          disabled={disabled?.z}
          title={disabled?.z ? disabledReason : undefined}
          value={value.z}
          onChange={(val) => onChange({ ...value, z: Number(val) }, "z")}
          onBlur={onApply}
          onKeyDown={handleKeyDown}
          decimalScale={3}
          fixedDecimalScale={false}
          step={0.1}
          size="sm"
          hideControls
          className={styles.input}
        />
      </Group>
    </Group>
  );

  if (labelPosition === "right") {
    return (
      <Group gap="md" wrap="nowrap">
        {content}
        <Text size="sm" c="dimmed" className={styles.rightLabel}>
          {label}
        </Text>
      </Group>
    );
  }

  return (
    <Stack gap="xs">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      {content}
    </Stack>
  );
}
