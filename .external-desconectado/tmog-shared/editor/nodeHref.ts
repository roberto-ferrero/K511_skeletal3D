export const WIKI_ORG_DRIVE_SPACE = "wiki_org";

export type NodeHrefInput = {
  type: string;
  id: string;
  resource?: { id?: string } | null;
  driveSpace?: string | null;
};

export function isWikiOrgNode(
  node: Pick<NodeHrefInput, "driveSpace">,
): boolean {
  return node.driveSpace === WIKI_ORG_DRIVE_SPACE;
}

const NON_NAVIGABLE = new Set([
  "file",
  "rules_engine_script",
  "game_engine_script",
  "script",
]);

export function nodeHref(node: NodeHrefInput): string {
  if (NON_NAVIGABLE.has(node.type)) return "#";
  const resourceId = node.resource?.id ?? node.id;
  const wiki = isWikiOrgNode(node);
  if (node.type === "board") return `/erp/boards/${resourceId}`;
  if (node.type === "project") return `/projects/${resourceId}/editor`;
  if (node.type === "prefab") return `/prefabs/${node.id}`;
  if (node.type === "composition") {
    return wiki ? `/wiki/${resourceId}` : `/composer/${resourceId}`;
  }
  if (node.type === "composer_ui_element") {
    return `/composer/prefabs/${node.id}`;
  }
  if (node.type === "composer_content_group") {
    return `/composer/groups/${node.id}`;
  }
  if (node.type === "composer_template") {
    return `/composer/templates/${node.id}`;
  }
  if (node.type === "folder" && wiki) {
    return `/wiki?folder=${resourceId}`;
  }
  if (node.type === "chat") return `/chat/${resourceId}`;
  if (node.type === "factsheet") return `/factsheets/${node.id}`;
  return "#";
}

export function taskHref(boardId: string, taskId: string): string {
  return `/erp/boards/${boardId}?task=${taskId}`;
}
