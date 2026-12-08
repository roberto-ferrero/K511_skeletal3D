import { Component, type ReactNode } from "react";
import { Stack, Text, Title } from "@mantine/core";
import { Button } from "@tmog/react";

type Props = {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
  onError?: (error: Error, info: { componentStack?: string | null }) => void;
};

type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    this.props.onError?.(error, info);
    if (import.meta.env.DEV) {
      console.error("[ErrorBoundary]", error, info);
    }
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.reset);
      }
      return <DefaultFallback error={this.state.error} onRetry={this.reset} />;
    }
    return this.props.children;
  }
}

function DefaultFallback({
  error,
  onRetry,
}: {
  error: Error;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex min-h-screen items-center justify-center bg-background p-6"
    >
      <Stack gap="sm" align="center" style={{ maxWidth: 480 }}>
        <Title order={2} c="white">
          Algo salió mal
        </Title>
        <Text c="gray.3" ta="center">
          {error.message || "Error inesperado."}
        </Text>
        <Button onClick={onRetry}>Reintentar</Button>
      </Stack>
    </div>
  );
}
