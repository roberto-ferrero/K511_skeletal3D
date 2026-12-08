import { Alert, Button, Group, Text } from "@mantine/core";
import {
  useImpersonationStatus,
  useStopImpersonation,
} from "@shared/api/accountsAdmin";

export function ImpersonationBanner() {
  const { data: status } = useImpersonationStatus();
  const stop = useStopImpersonation();

  if (!status?.active) return null;

  const targetLabel = status.target_name || status.target_email;
  const adminLabel = status.admin_name || status.admin_email;

  const handleStop = () => {
    stop.mutate(undefined, {
      onSuccess: () => {
        window.location.assign("/content-core");
      },
    });
  };

  return (
    <Alert color="yellow" radius={0}>
      <Group justify="space-between" wrap="nowrap">
        <Text size="sm" fw={500}>
          Impersonating: <strong>{targetLabel}</strong> — Original admin:{" "}
          <strong>{adminLabel}</strong>
        </Text>
        <Button
          color="orange"
          size="xs"
          loading={stop.isPending}
          onClick={handleStop}
        >
          Stop impersonation
        </Button>
      </Group>
    </Alert>
  );
}
