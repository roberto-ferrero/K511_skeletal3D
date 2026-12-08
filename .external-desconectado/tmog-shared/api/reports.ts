import { downloadFromApi } from "@shared/utils/downloadFromApi";

const BOARDS = "/api/v1/erp/boards";

export async function exportBoardReport(
  boardId: string,
  type: "text" | "progress",
): Promise<void> {
  await downloadFromApi(
    `${BOARDS}/${boardId}/report?type=${type}`,
    `report-board-${type}.md`,
  );
}

export async function exportBoardGantt(
  boardId: string,
  format: "table" | "mermaid",
): Promise<void> {
  await downloadFromApi(
    `${BOARDS}/${boardId}/gantt/export?format=${format}`,
    `gantt-board-${format}.md`,
    { accept: "application/json" },
  );
}

export async function exportTaskReport(taskId: string): Promise<void> {
  await downloadFromApi(
    `/api/v1/erp/tasks/${taskId}/report`,
    `report-task-${taskId}.md`,
  );
}
