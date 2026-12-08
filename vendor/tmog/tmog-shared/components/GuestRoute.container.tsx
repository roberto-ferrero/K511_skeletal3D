import { useEffect, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuthStore } from "@shared/stores/useAuthStore";

type GuestRouteProps = {
  children: ReactNode;
  /** Keep the TOTP step mounted while a login is waiting for the second factor. */
  allowTotp?: boolean;
};

export function GuestRoute({ children, allowTotp = false }: GuestRouteProps) {
  const status = useAuthStore((s) => s.status);
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    if (status === "idle") void hydrate();
  }, [status, hydrate]);

  if (status === "idle" || status === "hydrating") return null;

  if (status === "authenticated") {
    return <Navigate to="/" replace />;
  }

  if (status === "totp_required" && !allowTotp) {
    return <Navigate to="/login/two-factor" replace />;
  }

  return <>{children}</>;
}
