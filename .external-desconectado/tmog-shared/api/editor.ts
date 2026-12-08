import type { Project } from "@shared/types/pageGraph";
import type { Element } from "@shared/types/element";
import { apiGet } from "@shared/api/client";

export type CmsConfig = {
  project_types: string[];
  tags: string[];
  themes: string[];
  palettes: string[];
};

export async function fetchProjectForEditor(
  projectId: string,
  page?: string,
): Promise<Project> {
  const url = page
    ? `/api/v1/projects/${projectId}?page=${encodeURIComponent(page)}`
    : `/api/v1/projects/${projectId}`;
  const body = await apiGet<{ data: Project }>(url);
  return body.data;
}

export async function fetchElementsForProject(
  projectId: string,
): Promise<Element[]> {
  const body = await apiGet<{ elements: Element[] }>(
    `/api/v1/projects/${projectId}/elements`,
  );
  return body.elements;
}

export async function fetchCmsConfig(): Promise<CmsConfig> {
  const body = await apiGet<{ data: CmsConfig }>("/api/v1/cms/config");
  return body.data;
}
