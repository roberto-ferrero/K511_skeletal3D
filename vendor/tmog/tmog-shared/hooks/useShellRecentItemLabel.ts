import { useQuery } from "@tanstack/react-query";
import { driveNodeDisplayName, useDriveNode } from "@shared/api/drive";
import type { ShellRecentVisit } from "@shared/shell/shellRecentVisits";
import {
  getComposerGroup,
  getComposerPrefab,
  getComposerTemplate,
} from "@shared/api/composerPgt";

export function useShellRecentItemLabel(visit: ShellRecentVisit | null) {
  const driveType =
    visit?.kind === "project"
      ? "project"
      : visit?.kind === "composition"
        ? "composition"
        : null;
  const driveId = driveType ? visit.id : undefined;

  const driveQuery = useDriveNode(driveType, driveId, {
    enabled: Boolean(driveType && driveId),
  });

  const pgtQuery = useQuery({
    queryKey: ["shell-recent-pgt-label", visit?.kind, visit?.id],
    enabled: visit?.kind === "pgt",
    queryFn: async () => {
      if (!visit || visit.kind !== "pgt") return "";
      if (visit.pgt_kind === "prefab") {
        return (await getComposerPrefab(visit.id)).name;
      }
      if (visit.pgt_kind === "group") {
        return (await getComposerGroup(visit.id)).name;
      }
      return (await getComposerTemplate(visit.id)).name;
    },
    staleTime: 60_000,
  });

  if (!visit) {
    return { text: "", isLoading: false };
  }

  if (visit.kind === "pgt") {
    return {
      text: pgtQuery.data || visit.id,
      isLoading: pgtQuery.isLoading && !pgtQuery.data,
    };
  }

  const fromDrive = driveNodeDisplayName(driveQuery.data);
  return {
    text: fromDrive || visit.id,
    isLoading: driveQuery.isLoading && !fromDrive,
  };
}
