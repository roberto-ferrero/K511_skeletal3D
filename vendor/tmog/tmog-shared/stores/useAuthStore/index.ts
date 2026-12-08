import { create } from "zustand";
import { isAxiosError } from "axios";
import type { AxiosRequestConfig } from "axios";
import {
  apiDelete,
  apiGet,
  apiPost,
  markAuthConfirmed,
} from "@shared/api/client";
import { disconnect as disconnectSocket } from "@shared/stores/useSocketStore";
import type {
  CurrentUser,
  LoginPayload,
  LoginResponse,
} from "@shared/api/auth";

export type AuthStatus =
  | "idle"
  | "hydrating"
  | "authenticated"
  | "unauthenticated"
  | "totp_required";

type AuthState = {
  user: CurrentUser | null;
  status: AuthStatus;
  hydrate: () => Promise<void>;
  login: (payload: LoginPayload) => Promise<LoginResponse>;
  verifyTotp: (code: string) => Promise<CurrentUser>;
  establishSession: (user: CurrentUser) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: CurrentUser | null) => void;
};

const ME_CONFIG = {
  skipAuthRedirect: true,
  skipForbiddenRedirect: true,
} as AxiosRequestConfig & {
  skipAuthRedirect: boolean;
  skipForbiddenRedirect: boolean;
};

/**
 * Drops any socket bound to the previous identity.
 *
 * The socket token is minted per user and cached on `window.userToken` for the
 * lifetime of the page, while the Phoenix socket keeps the identity it
 * connected with. Signing in as someone else without a hard reload would
 * otherwise leave channels joined as the previous user (#550).
 */
function resetSocketIdentity(): void {
  disconnectSocket();
  window.userToken = "";
}

/**
 * Confirms the freshly created session against /api/v1/me before the app
 * mounts protected routes.
 *
 * `ProtectedRoute` only blocks the tree while the status is `idle`/`hydrating`,
 * so without this an in-app login mounts everything immediately and fires its
 * whole burst of authenticated requests as the very first use of the new
 * cookie — the race behind the transient 403s in #550.
 */
async function fetchMe(): Promise<CurrentUser> {
  const { user } = await apiGet<{ user: CurrentUser }>("/api/v1/me", ME_CONFIG);
  return user;
}

async function confirmSession(
  set: (partial: Partial<AuthState>) => void,
  fallbackUser: CurrentUser,
): Promise<void> {
  set({ user: fallbackUser, status: "hydrating" });
  try {
    const user = await fetchMe();
    markAuthConfirmed();
    set({ user, status: "authenticated" });
    return;
  } catch {
    // Fall through to a single retry below.
  }

  try {
    // One retry: a transient hiccup here would otherwise leave the redirect
    // guards disarmed for the whole page session, so a *genuine* permission
    // error would render a broken page instead of /403.
    const user = await fetchMe();
    markAuthConfirmed();
    set({ user, status: "authenticated" });
  } catch (err) {
    if (isAxiosError(err) && err.response?.status === 401) {
      // The brand-new session is not usable at all — do not pretend otherwise.
      resetSocketIdentity();
      set({ user: null, status: "unauthenticated" });
      return;
    }
    // Network or server error: keep the user from the login response so the
    // app still works, with the guards left disarmed.
    set({ user: fallbackUser, status: "authenticated" });
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: "idle",

  setUser: (user) =>
    set({ user, status: user ? "authenticated" : "unauthenticated" }),

  hydrate: async () => {
    set({ status: "hydrating" });
    try {
      const { user } = await apiGet<{ user: CurrentUser }>("/api/v1/me", {
        skipAuthRedirect: true,
      } as AxiosRequestConfig & { skipAuthRedirect: boolean });
      markAuthConfirmed();
      set({ user, status: "authenticated" });
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 401) {
        set({ user: null, status: "unauthenticated" });
        return;
      }
      set({ user: null, status: "unauthenticated" });
      throw err;
    }
  },

  login: async (payload) => {
    resetSocketIdentity();
    const response = await apiPost<LoginResponse>("/api/v1/session", {
      session: payload,
    });
    if ("totp_required" in response && response.totp_required) {
      set({ status: "totp_required", user: null });
      return response;
    }
    if ("user" in response && response.user) {
      await confirmSession(set, response.user);
    }
    return response;
  },

  verifyTotp: async (code) => {
    resetSocketIdentity();
    const { user } = await apiPost<{ user: CurrentUser }>(
      "/api/v1/session/totp",
      { code },
    );
    await confirmSession(set, user);
    return user;
  },

  /**
   * Adopts a session created outside the password form — today the Google
   * profile-completion flow. Same guarantees as `login()`: the socket drops any
   * previous identity and the session is confirmed before protected routes
   * mount. Plain `setUser` skips both.
   */
  establishSession: async (user) => {
    resetSocketIdentity();
    await confirmSession(set, user);
  },

  logout: async () => {
    try {
      await apiDelete("/api/v1/session");
    } finally {
      resetSocketIdentity();
      set({ user: null, status: "unauthenticated" });
    }
  },
}));
