import type { EditorCommand } from "./history";
import type { ProjectDocument } from "./model";
import { openAssetDraft, prepareAssetPublication } from "./assetDraft";
export type LibraryItem = { kind: "folder" | "asset"; id: string };
function library(document: ProjectDocument) {
  return (document.library ??= { folders: [], assetFolders: {} });
}
export function createLibraryFolder(
  id: string,
  name: string,
  parentId: string | null = null,
): EditorCommand {
  return {
    label: "Create library folder",
    apply(document) {
      library(document).folders.push({ id, name, parentId });
      return document;
    },
  };
}
export function moveLibraryItem(
  item: LibraryItem,
  folderId: string | null,
): EditorCommand {
  return {
    label: "Move library item",
    apply(document) {
      const data = library(document);
      if (
        folderId !== null &&
        !data.folders.some((folder) => folder.id === folderId)
      )
        throw new Error("Missing library folder");
      if (item.kind === "folder") {
        const folder = data.folders.find((folder) => folder.id === item.id);
        if (!folder) throw new Error("Missing library folder");
        folder.parentId = folderId;
      } else {
        if (!document.assets.some((asset) => asset.id === item.id))
          throw new Error("Missing library asset");
        data.assetFolders[item.id] = folderId;
      }
      return document;
    },
  };
}
export function renameLibraryItem(
  document: ProjectDocument,
  item: LibraryItem,
  name: string,
): EditorCommand {
  if (item.kind === "asset") {
    const draft = openAssetDraft(document, item.id);
    draft.candidate.name = name;
    return prepareAssetPublication(document, draft);
  }
  return {
    label: "Rename library folder",
    apply(project) {
      const folder = library(project).folders.find(
        (folder) => folder.id === item.id,
      );
      if (!folder) throw new Error("Missing library folder");
      folder.name = name;
      return project;
    },
  };
}
