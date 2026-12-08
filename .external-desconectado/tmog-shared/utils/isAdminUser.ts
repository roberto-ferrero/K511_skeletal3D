import type { CurrentUser } from "@shared/api/auth";

export function isAdminUser(user: CurrentUser | null | undefined): boolean {
  if (!user) return false;
  return (
    user.roles?.includes("admin") === true ||
    user.roles?.includes("super_admin") === true
  );
}

export function isSuperAdminUser(
  user: CurrentUser | null | undefined,
): boolean {
  return user?.roles?.includes("super_admin") === true;
}
