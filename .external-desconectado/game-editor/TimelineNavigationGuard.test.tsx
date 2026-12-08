import { transferableAbortController } from "node:util";

import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@tmog/react";
import {
  createMemoryRouter,
  Link,
  Route,
  RouterProvider,
  Routes,
  useLocation,
} from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requestDocumentNavigation } from "@shared/spa/router";

import type { TimelineSession } from "./TimelineSession";
import { TimelineSessionContext } from "./timelineContext";
import { TimelineNavigationGuard } from "./TimelineNavigationGuard";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

// Node's Request rejects jsdom's AbortSignal. Keep both Web APIs in Node's
// realm while testing the real data router rather than mocking navigation.
beforeEach(() => {
  vi.stubGlobal("AbortController", transferableAbortController().constructor);
});
afterEach(() => vi.unstubAllGlobals());

function setup({
  dirty = true,
  saving = false,
  entries = ["/projects/one/editor?page=one"],
} = {}) {
  const state = { dirty, saving };
  const listeners = new Set<() => void>();
  const session = {
    hasUnsavedChanges: vi.fn(() => state.dirty || state.saving),
    isSaving: () => state.saving,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    cancelPendingEdits: vi.fn(),
    saveAll: vi.fn(async () => {
      state.dirty = false;
      return true;
    }),
    discardAll: vi.fn(() => {
      state.dirty = false;
    }),
  };
  function Editor() {
    const location = useLocation();
    return (
      <TimelineSessionContext.Provider
        value={session as unknown as TimelineSession}
      >
        <TimelineNavigationGuard />
        <output>{location.pathname + location.search + location.hash}</output>
        <Link to="?page=two">level</Link>
        <Link to="/outside">leave</Link>
      </TimelineSessionContext.Provider>
    );
  }
  // Match the application: a data router wrapping existing descendant Routes.
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <Routes>
            <Route path="/projects/:projectId/editor" element={<Editor />} />
            <Route path="/outside" element={<p>outside</p>} />
          </Routes>
        ),
      },
    ],
    { initialEntries: entries, initialIndex: entries.length - 1 },
  );
  const rendered = render(
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>,
  );
  return {
    ...rendered,
    state,
    session,
    router,
    notify: () => listeners.forEach((listener) => listener()),
  };
}

function button(action: "cancel" | "discard" | "save_continue" | "saving") {
  if (action !== "cancel")
    return screen.getByRole("button", { name: `timeline.${action}` });
  // The DS close icon also announces Cancel; select the footer text.
  return screen
    .getByText(`timeline.${action}`, { selector: "button span" })
    .closest("button")!;
}

async function blockLevel() {
  fireEvent.click(screen.getByRole("link", { name: "level" }));
  return screen.findByRole("dialog");
}

describe("TimelineNavigationGuard", () => {
  it("allows a clean level change through descendant Routes", async () => {
    const { router } = setup({ dirty: false });
    fireEvent.click(screen.getByRole("link", { name: "level" }));
    await waitFor(() => expect(router.state.location.search).toBe("?page=two"));
    expect(router.state.location.pathname).toBe("/projects/one/editor");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Cancel keeps the level and draft; Escape cancels another attempt", async () => {
    const { router, state, session } = setup();
    await blockLevel();
    expect(session.cancelPendingEdits).toHaveBeenCalled();
    fireEvent.click(button("cancel"));
    expect(router.state.location.search).toBe("?page=one");
    expect(state.dirty).toBe(true);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await blockLevel();
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(router.state.location.search).toBe("?page=one");
    expect(session.discardAll).not.toHaveBeenCalled();
    expect(session.saveAll).not.toHaveBeenCalled();
  });

  it("discards before leaving the editor", async () => {
    const { session, router, state } = setup();
    fireEvent.click(screen.getByRole("link", { name: "leave" }));
    await screen.findByRole("dialog");
    fireEvent.click(button("discard"));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/outside"),
    );
    expect(session.discardAll).toHaveBeenCalledOnce();
    expect(state.dirty).toBe(false);
  });

  it("waits for a successful save and blocks duplicate actions, dismissal and Escape", async () => {
    const { router, session, state } = setup();
    let finish!: (saved: boolean) => void;
    session.saveAll.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    await blockLevel();
    fireEvent.click(button("save_continue"));
    expect(button("saving")).toBeDisabled();
    expect(button("cancel")).toBeDisabled();
    expect(button("discard")).toBeDisabled();
    fireEvent.click(button("saving"));
    fireEvent.click(button("cancel"));
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(session.saveAll).toHaveBeenCalledOnce();
    expect(router.state.location.search).toBe("?page=one");
    await act(async () => {
      state.dirty = false;
      finish(true);
    });
    await waitFor(() => expect(router.state.location.search).toBe("?page=two"));
  });

  it.each(["rejected", "thrown", "new-edit"])(
    "retains the draft and pending destination after a %s save, allowing Cancel",
    async (failure) => {
      const { router, state, session } = setup();
      if (failure === "thrown")
        session.saveAll.mockRejectedValue(new Error("network"));
      else session.saveAll.mockResolvedValue(failure === "new-edit");
      await blockLevel();
      fireEvent.click(button("save_continue"));
      await screen.findByRole("alert");
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(button("save_continue")).toBeEnabled();
      expect(router.state.location.search).toBe("?page=one");
      expect(state.dirty).toBe(true);
      fireEvent.click(button("cancel"));
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(router.state.location.search).toBe("?page=one");
    },
  );

  it("cannot discard or leave while a save started in the panel is still pending", async () => {
    const { router, session, state, notify } = setup({ saving: true });
    await blockLevel();
    expect(button("discard")).toBeDisabled();
    expect(button("saving")).toBeDisabled();
    expect(button("cancel")).toBeEnabled();
    fireEvent.click(button("discard"));
    expect(session.discardAll).not.toHaveBeenCalled();
    expect(router.state.location.search).toBe("?page=one");
    fireEvent.click(button("cancel"));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await blockLevel();
    act(() => {
      state.saving = false;
      notify();
    });
    expect(button("discard")).toBeEnabled();
    fireEvent.click(button("discard"));
    await waitFor(() => expect(router.state.location.search).toBe("?page=two"));
  });

  it("does not proceed if discard leaves any pending work", async () => {
    const { session, router } = setup();
    session.discardAll.mockImplementation(() => {});
    await blockLevel();
    fireEvent.click(button("discard"));
    expect(router.state.location.search).toBe("?page=one");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("blocks history back and forward without losing the original history entry on Cancel", async () => {
    const { router, state } = setup({
      entries: [
        "/projects/one/editor?page=one",
        "/projects/one/editor?page=two",
      ],
    });
    await act(async () => {
      await router.navigate(-1);
    });
    await screen.findByRole("dialog");
    fireEvent.click(button("cancel"));
    expect(router.state.location.search).toBe("?page=two");
    await act(async () => {
      await router.navigate(-1);
    });
    fireEvent.click(button("discard"));
    await waitFor(() => expect(router.state.location.search).toBe("?page=one"));
    state.dirty = true;
    await act(async () => {
      await router.navigate(1);
    });
    await screen.findByRole("dialog");
    expect(router.state.location.search).toBe("?page=one");
    fireEvent.click(button("discard"));
    await waitFor(() => expect(router.state.location.search).toBe("?page=two"));
  });

  it("allows hash and non-level query updates without a warning", async () => {
    const { router } = setup();
    await act(async () => {
      await router.navigate("?page=one&tab=assets#selection");
    });
    expect(router.state.location.search).toBe("?page=one&tab=assets");
    expect(router.state.location.hash).toBe("#selection");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("uses a native warning only while dirty, and removes it on unmount", () => {
    const { state, unmount } = setup();
    const unload = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(unload()).toBe(true);
    state.dirty = false;
    expect(unload()).toBe(false);
    state.dirty = true;
    unmount();
    expect(unload()).toBe(false);
  });

  it("guards full-document navigation, retaining its original continuation until discard", async () => {
    const { session, unmount } = setup();
    const visit = vi.fn();
    act(() => requestDocumentNavigation(visit));
    await screen.findByRole("dialog");
    expect(visit).not.toHaveBeenCalled();
    fireEvent.click(button("cancel"));
    expect(visit).not.toHaveBeenCalled();
    act(() => requestDocumentNavigation(visit));
    fireEvent.click(button("discard"));
    expect(session.discardAll).toHaveBeenCalledOnce();
    expect(visit).toHaveBeenCalledOnce();
    unmount();
    requestDocumentNavigation(visit);
    expect(visit).toHaveBeenCalledTimes(2);
  });
});
