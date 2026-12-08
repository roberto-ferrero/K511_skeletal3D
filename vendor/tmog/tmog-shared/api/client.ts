import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";
import { http, HttpRequest } from "@shared/http/httpRequest";

/**
 * Shared axios instance for React Query. Reuses `HttpRequest` so CSRF and
 * `withCredentials` handling stay in one place, and adds global response
 * interceptors that redirect to `/login` on 401 and surface 5xx errors.
 */
const axiosInstance: AxiosInstance = http.instance;

let redirectingToLogin = false;
let redirectingToForbidden = false;
let _verifyingSession = false;
let sessionProbe: Promise<boolean> | null = null;

/**
 * Set to true after a successful hydration of /api/v1/me.
 * The 401 and 403 interceptors only trigger a redirect when auth was previously
 * confirmed, preventing false redirects from background calls on startup and
 * from the burst of requests fired right after an in-app login (#550).
 */
let _hadSuccessfulAuth = false;

/** Call after a successful GET /api/v1/me to arm the redirect guards. */
export function markAuthConfirmed(): void {
  _hadSuccessfulAuth = true;
}

/** Resets interceptor state — only used in tests. */
export function _resetAuthInterceptor(): void {
  redirectingToLogin = false;
  redirectingToForbidden = false;
  _verifyingSession = false;
  _hadSuccessfulAuth = false;
  sessionProbe = null;
}

type AuthAwareConfig = AxiosRequestConfig & {
  skipAuthRedirect?: boolean;
  skipForbiddenRedirect?: boolean;
};

/** Config for internal probes: never let them trigger a redirect themselves. */
const PROBE_CONFIG: AuthAwareConfig = {
  skipAuthRedirect: true,
  skipForbiddenRedirect: true,
};

/**
 * Verifies the session with /api/v1/me before redirecting to login.
 * This prevents spurious 401s from background/passive requests from kicking
 * the user out when their session is actually still valid.
 */
function verifySessionAndRedirect(): void {
  if (_verifyingSession || redirectingToLogin) return;
  _verifyingSession = true;

  http
    .get("/api/v1/me", PROBE_CONFIG)
    .then(() => {
      // Session is still valid — the 401 was spurious, do nothing.
      _verifyingSession = false;
    })
    .catch((err: unknown) => {
      _verifyingSession = false;
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        // Session is genuinely expired — redirect to login.
        if (!redirectingToLogin) {
          redirectingToLogin = true;
          window.location.assign("/login");
        }
      }
      // For network errors or 5xx, don't redirect — let the UI surface them.
    });
}

/**
 * Asks /api/v1/me whether the session is usable, collapsing concurrent callers
 * onto a single request: a dashboard that fires many forbidden queries at once
 * should not produce one probe per query.
 *
 * A 401 here means the session is genuinely gone. The 401 interceptor cannot
 * act on it — the failing request was a 403, and the probe itself is marked
 * `skipAuthRedirect` — so the redirect to /login is owned here.
 */
function probeSession(): Promise<boolean> {
  if (!sessionProbe) {
    sessionProbe = http
      .get("/api/v1/me", PROBE_CONFIG)
      .then(() => true)
      .catch((err: unknown) => {
        if (
          axios.isAxiosError(err) &&
          err.response?.status === 401 &&
          !redirectingToLogin
        ) {
          redirectingToLogin = true;
          window.location.assign("/login");
        }
        return false;
      })
      .finally(() => {
        sessionProbe = null;
      });
  }
  return sessionProbe;
}

/**
 * Decides whether a 403 is genuine before tearing the app down with a
 * full-page redirect to /403.
 *
 * Right after login the session cookie is brand new and a request can come
 * back forbidden while the session settles (#550). A single 403 from any
 * background query used to redirect the whole app, so we confirm first:
 * the session must answer /api/v1/me, and an idempotent request is replayed
 * once — only a 403 that survives both is treated as a real permission error.
 */
async function isForbiddenGenuine(config: AuthAwareConfig | undefined) {
  if (!(await probeSession())) {
    // The session is not usable. probeSession has already sent the user to
    // /login when that is the right destination; /403 would hide it.
    return false;
  }

  const method = (config?.method ?? "get").toLowerCase();
  const isReplayable = method === "get" || method === "head";
  if (!config || !isReplayable) {
    // Non-idempotent calls are not replayed. The session is confirmed usable,
    // so treat the 403 as a real permission error.
    return true;
  }

  if (redirectingToForbidden || redirectingToLogin) return false;

  try {
    await axiosInstance.request({ ...config, ...PROBE_CONFIG });
    // The replay succeeded — the 403 was transient.
    return false;
  } catch (err: unknown) {
    return axios.isAxiosError(err) && err.response?.status === 403;
  }
}

/** True when the page is already somewhere a 403 redirect must not disturb. */
function isOnRedirectTarget(): boolean {
  const path = window.location.pathname;
  return path.startsWith("/403") || path.startsWith("/login");
}

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status as number | undefined;
    const requestUrl = error?.config?.url as string | undefined;
    const skipRedirect = error?.config?.skipAuthRedirect as boolean | undefined;

    if (status === 401 && typeof window !== "undefined") {
      if (!redirectingToLogin && !skipRedirect && _hadSuccessfulAuth) {
        console.warn(
          `[auth] Received 401 from ${requestUrl ?? "unknown endpoint"}, verifying session…`,
        );
        const currentPath = window.location.pathname + window.location.search;
        if (!currentPath.startsWith("/login")) {
          verifySessionAndRedirect();
        }
      }
    }
    if (
      status === 403 &&
      typeof window !== "undefined" &&
      !error?.config?.skipForbiddenRedirect &&
      !redirectingToForbidden &&
      !redirectingToLogin &&
      _hadSuccessfulAuth
    ) {
      if (!isOnRedirectTarget()) {
        const genuine = await isForbiddenGenuine(
          error.config as AuthAwareConfig | undefined,
        );
        // The probe and the replay take up to two round-trips. The user may
        // have navigated away, or a concurrent 401 may have started its own
        // redirect, so the decision has to be re-checked against the state as
        // it is now — not as it was when the 403 arrived.
        if (
          genuine &&
          !redirectingToForbidden &&
          !redirectingToLogin &&
          !isOnRedirectTarget()
        ) {
          redirectingToForbidden = true;
          window.location.assign("/403");
        }
      }
    }
    return Promise.reject(error);
  },
);

export const apiClient = axiosInstance;
export { http, HttpRequest };

export async function apiGet<T>(url: string, config?: AxiosRequestConfig) {
  return http.get<T>(url, config);
}

export async function apiPost<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
) {
  return http.post<T>(url, body, config);
}

export async function apiPatch<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
) {
  return http.patch<T>(url, body, config);
}

export async function apiPut<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
) {
  return http.put<T>(url, body, config);
}

export async function apiDelete<T>(url: string, config?: AxiosRequestConfig) {
  return http.delete<T>(url, config);
}

export { axios };
