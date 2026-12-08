import axios from "axios";
import { apiClient } from "@shared/api/client";

function parseFilename(contentDisposition: string | undefined): string | null {
  if (!contentDisposition) return null;
  const match = contentDisposition.match(/filename="([^"]+)"/);
  return match?.[1] ?? null;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

async function parseBlobError(blob: Blob): Promise<Error> {
  const text = await blob.text();
  try {
    const parsed = JSON.parse(text) as {
      error?: { message?: string };
    };
    return new Error(parsed.error?.message ?? "Download failed");
  } catch {
    return new Error("Download failed");
  }
}

export async function downloadFromApi(
  url: string,
  fallbackFilename: string,
  options?: { accept?: string },
): Promise<void> {
  const accept = options?.accept ?? "text/markdown";

  try {
    const response = await apiClient.get<Blob>(url, {
      responseType: "blob",
      headers: {
        Accept: accept,
      },
    });

    const contentType = response.headers["content-type"] as string | undefined;
    if (contentType?.includes("application/json")) {
      throw await parseBlobError(response.data);
    }

    const filename =
      parseFilename(
        response.headers["content-disposition"] as string | undefined,
      ) ?? fallbackFilename;

    triggerDownload(response.data, filename);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      const contentType = error.response.headers["content-type"] as
        | string
        | undefined;
      if (contentType?.includes("application/json")) {
        throw await parseBlobError(error.response.data);
      }
    }
    throw error;
  }
}
