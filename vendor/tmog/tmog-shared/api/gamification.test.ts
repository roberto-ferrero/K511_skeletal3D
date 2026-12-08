import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@shared/api/client", () => ({
  apiGet: vi.fn(),
}));

import { apiGet } from "@shared/api/client";

import {
  fetchGamificationProfile,
  fetchGamificationTasks,
} from "./gamification";

describe("gamification API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetchGamificationProfile parses JSON:API attributes", async () => {
    vi.mocked(apiGet).mockResolvedValue({
      data: {
        type: "gamification_profile",
        id: "user-1",
        attributes: { total_points: 525, erp_suspended_at: null },
      },
    });

    const profile = await fetchGamificationProfile();

    expect(apiGet).toHaveBeenCalledWith("/api/v1/gamification/profile");
    expect(profile.total_points).toBe(525);
    expect(profile.erp_suspended_at).toBeNull();
  });

  it("fetchGamificationTasks builds pagination and state filter query", async () => {
    vi.mocked(apiGet).mockResolvedValue({
      data: [],
      meta: { current_page: 2, total_count: 0 },
    });

    await fetchGamificationTasks({
      page: 2,
      pageSize: 10,
      state: "done",
    });

    expect(apiGet).toHaveBeenCalledWith(
      "/api/v1/gamification/profile/tasks?page%5Bnumber%5D=2&page%5Bsize%5D=10&filter%5Bstate%5D=done&sort=-inserted_at",
    );
  });
});
