import { useQuery } from "@tanstack/react-query";

import { apiGet } from "./client";

export type GraphNodeKind = "wiki" | "composition" | "project" | "board_task";

export type ContentGraphNode = {
  id: string;
  kind: GraphNodeKind;
  title: string;
  drive_type: string | null;
  resource_id: string;
  space_slug: string | null;
  board_id?: string;
  number?: number;
  degree: number;
  in_scope: boolean;
};

export type ContentGraphEdge = {
  id: string;
  source: string;
  target: string;
  weight: number;
  external: boolean;
};

export type ContentGraphResponse = {
  data: { nodes: ContentGraphNode[]; edges: ContentGraphEdge[] };
  meta: { node_count: number; edge_count: number; truncated: boolean };
};

export type ContentGraphParams = {
  space?: string;
  folder_id?: string | null;
  recursive?: boolean;
  include_neighbors?: boolean;
  focus_ref?: string;
  depth?: number;
  kinds?: GraphNodeKind[];
  tag_ids?: string[];
};

function toQuery(
  params: ContentGraphParams,
): Record<string, string | string[]> {
  const q: Record<string, string | string[]> = {};
  if (params.space) q.space = params.space;
  if (params.folder_id) q.folder_id = params.folder_id;
  if (params.recursive === false) q.recursive = "false";
  if (params.include_neighbors) q.include_neighbors = "true";
  if (params.focus_ref) q.focus_ref = params.focus_ref;
  if (params.depth != null) q.depth = String(params.depth);
  if (params.kinds?.length) q.kinds = params.kinds;
  if (params.tag_ids?.length) q.tag_ids = params.tag_ids;
  return q;
}

export async function fetchContentGraph(
  params: ContentGraphParams = {},
): Promise<ContentGraphResponse> {
  return apiGet<ContentGraphResponse>("/api/v1/composer/content-graph", {
    params: toQuery(params),
  });
}

export function contentGraphQueryKey(params: ContentGraphParams) {
  return ["content-graph", params] as const;
}

export function useContentGraph(
  params: ContentGraphParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: contentGraphQueryKey(params),
    queryFn: () => fetchContentGraph(params),
    staleTime: 60_000,
    enabled: options?.enabled ?? true,
  });
}
