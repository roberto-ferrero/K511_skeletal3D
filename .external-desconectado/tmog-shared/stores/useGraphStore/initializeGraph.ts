import { normalizeProjectMetadata } from "@shared/utils/projectMetadata";

import type { Graph, Page, Block, Component, Project } from "@/types/pageGraph";

export interface InitializeGraphInput {
  project: Project;
  pageParam?: string;
}

export const initializeGraph = ({
  project,
  pageParam,
}: InitializeGraphInput): Graph => {
  const pages: Map<string, Page> = new Map();
  const pageIds: string[] = [];
  const blocks = new Map();
  const blockIds: string[] = [];
  const blockChildren = new Map();
  const components = new Map();
  const blockComponents = new Map();

  const selectedPageId = pageParam || project.pages?.[0]?.client_id;

  project.pages?.forEach((pageData: Page) => {
    const page: Page = {
      id: pageData.id,
      name: pageData.name,
      metadata: pageData.metadata || {},
      index: pageData.index || 0,
      client_id: pageData.client_id,
    };
    pages.set(pageData.client_id, page);
    pageIds.push(pageData.client_id);

    pageData.blocks?.forEach((blockData: Block) => {
      blocks.set(blockData.client_id, blockData);

      if (pageData.client_id === selectedPageId) {
        if (!blockData.parent_block_client_id) {
          blockIds.push(blockData.client_id);
        } else {
          const parentClientId = blockData.parent_block_client_id;
          if (parentClientId) {
            if (!blockChildren.has(parentClientId)) {
              blockChildren.set(parentClientId, []);
            }
            blockChildren.get(parentClientId)!.push(blockData.client_id);
          }
        }
      }

      const blockComponentIds: string[] = [];
      blockData.components?.forEach((componentData: Component) => {
        const component = {
          ...componentData,
          components_assets: componentData.components_assets || [],
        };
        components.set(componentData.client_id, component);
        if (pageData.client_id === selectedPageId) {
          blockComponentIds.push(componentData.client_id);
        }
      });

      if (
        pageData.client_id === selectedPageId &&
        blockComponentIds.length > 0
      ) {
        blockComponents.set(blockData.client_id, blockComponentIds);
      }
    });
  });

  const { favorite: _favorite, ...projectWithoutFavorite } = project;

  return {
    ...projectWithoutFavorite,
    metadata: normalizeProjectMetadata(project.metadata),
    page_client_id: selectedPageId,
    selected_block_client_id: null,
    multiselected_block_client_ids: new Set<string>(),
    editing_lock: null,
    pages,
    page_ids: pageIds,
    blocks,
    block_ids: blockIds,
    block_children: blockChildren,
    components,
    block_components: blockComponents,
    page_owners: new Map(),
    page_users: new Map(),
  } as Graph;
};
