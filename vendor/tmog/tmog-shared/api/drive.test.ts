import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@shared/api/client", () => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
}));

import { apiGet, apiPost } from "@shared/api/client";

import {
  bulkImportCompositions,
  fetchDriveFile,
  fetchDriveFiles,
  fetchDriveFileUrl,
  fetchDriveNodes,
  uploadDriveFile,
} from "./drive";

describe("drive files API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetchDriveFiles calls list endpoint with filters", async () => {
    vi.mocked(apiGet).mockResolvedValue({
      data: [],
      meta: { current_page: 1, total_count: 0 },
    });

    await fetchDriveFiles({
      page: 1,
      pageSize: 20,
      ownerType: "drive.file",
      createdById: "user-1",
      q: "report",
    });

    expect(apiGet).toHaveBeenCalledWith(
      "/api/v1/drive/files?page%5Bnumber%5D=1&page%5Bsize%5D=20&q=report&owner_type=drive.file&created_by_id=user-1",
    );
  });

  it("fetchDriveFiles passes content_type for MIME filters", async () => {
    vi.mocked(apiGet).mockResolvedValue({
      data: [],
      meta: { current_page: 1, total_count: 0 },
    });

    await fetchDriveFiles({
      contentType: "font/woff2,font/ttf",
      folderId: "folder-1",
    });

    expect(apiGet).toHaveBeenCalledWith(
      "/api/v1/drive/files?folder_id=folder-1&content_type=font%2Fwoff2%2Cfont%2Fttf",
    );
  });

  it("fetchDriveFileUrl reads url from response root", async () => {
    vi.mocked(apiGet).mockResolvedValue({ url: "https://example.com/file" });

    const url = await fetchDriveFileUrl("file-1");

    expect(apiGet).toHaveBeenCalledWith("/api/v1/drive/files/file-1/url", {
      skipForbiddenRedirect: true,
    });
    expect(url).toBe("https://example.com/file");
  });

  it("uploadDriveFile skips the shared 403 redirect", async () => {
    vi.mocked(apiPost).mockResolvedValue({ data: { id: "file-1" } });
    const file = new File(["x"], "a.png", { type: "image/png" });

    await uploadDriveFile(file, "folder-1");

    expect(apiPost).toHaveBeenCalledWith(
      "/api/v1/drive/files",
      expect.any(FormData),
      {
        headers: { "Content-Type": "multipart/form-data" },
        skipForbiddenRedirect: true,
      },
    );
  });

  it("bulkImportCompositions posts to the composer import endpoint", async () => {
    vi.mocked(apiPost).mockResolvedValue({ data: [] });
    const files = [
      new File(["one"], "a.docx", {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      }),
    ];

    await bulkImportCompositions({ files, folderId: "folder-1" });

    expect(apiPost).toHaveBeenCalledWith(
      "/api/v1/composer/compositions/import",
      expect.any(FormData),
      {
        headers: { "Content-Type": "multipart/form-data" },
        skipForbiddenRedirect: true,
      },
    );
    const form = vi.mocked(apiPost).mock.calls[0]?.[1] as FormData;
    expect(form.getAll("files[]")).toHaveLength(1);
    expect(form.get("folder_id")).toBe("folder-1");
    expect(form.get("rasterize")).toBeNull();
  });

  it("fetchDriveNodes sends search, tags and page without folder_id", async () => {
    vi.mocked(apiGet).mockResolvedValue({
      data: [],
      meta: { current_page: 2, total_pages: 3, total_count: 41 },
    });

    await fetchDriveNodes({
      type: "file",
      q: "hero",
      tagIds: ["tag-1"],
      page: 2,
      pageSize: 20,
    });

    expect(apiGet).toHaveBeenCalledWith(
      "/api/v1/drive/nodes?q=hero&type=file&page%5Bnumber%5D=2&page%5Bsize%5D=20&tag_ids=tag-1",
    );
  });

  it("fetchDriveFile calls show endpoint by id", async () => {
    vi.mocked(apiGet).mockResolvedValue({
      data: { id: "file-1", filename: "doc.pdf", owner_type: "drive.file" },
    });

    const file = await fetchDriveFile("file-1");

    expect(apiGet).toHaveBeenCalledWith("/api/v1/drive/files/file-1");
    expect(file.filename).toBe("doc.pdf");
  });
});
