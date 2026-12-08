import type { Project, Page, Block, Component } from "@/types/pageGraph";
import { initializeGraph } from "./initializeGraph";

describe("initializeGraph", () => {
  const createMockComponent = (clientId: string): Component => ({
    client_id: clientId,
    type: "script",
    block_id: `block-${clientId}`,
    metadata: {},
    components_assets: [],
  });

  const createMockBlock = (
    clientId: string,
    parentId?: string,
    components?: Component[],
  ): Block => ({
    type: "object3d",
    name: `Block ${clientId}`,
    client_id: clientId,
    metadata: {
      matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    },
    parent_block_client_id: parentId,
    components: components || [],
  });

  const createMockPage = (
    clientId: string,
    index: number,
    blocks?: Block[],
  ): Page => ({
    id: `page-${clientId}`,
    client_id: clientId,
    name: `Page ${clientId}`,
    index,
    metadata: {},
    blocks: blocks || [],
  });

  const createMockProject = (pages: Page[]): Project => ({
    id: "project-1",
    name: "Test Project",
    description: "Test",
    project_type: "presentation",
    status: "active",
    favorite: false,
    metadata: {
      keep_proportions: true,
      width: 1920,
      height: 1080,
      ratio: "16:9",
      tags: [],
      command_mappings: [],
      axis_mappings: [],
    },
    pages,
  });

  it("should initialize graph with empty project", () => {
    const project = createMockProject([]);
    const graph = initializeGraph({ project });

    expect(graph.pages.size).toBe(0);
    expect(graph.page_ids).toEqual([]);
    expect(graph.blocks.size).toBe(0);
    expect(graph.components.size).toBe(0);
  });

  it("should initialize graph with single page", () => {
    const page = createMockPage("page-1", 0);
    const project = createMockProject([page]);
    const graph = initializeGraph({ project });

    expect(graph.pages.size).toBe(1);
    expect(graph.page_ids).toEqual(["page-1"]);
    expect(graph.page_client_id).toBe("page-1");
  });

  it("should select first page by default", () => {
    const pages = [
      createMockPage("page-1", 0),
      createMockPage("page-2", 1),
      createMockPage("page-3", 2),
    ];
    const project = createMockProject(pages);
    const graph = initializeGraph({ project });

    expect(graph.page_client_id).toBe("page-1");
  });

  it("should select page based on pageParam", () => {
    const pages = [
      createMockPage("page-1", 0),
      createMockPage("page-2", 1),
      createMockPage("page-3", 2),
    ];
    const project = createMockProject(pages);
    const graph = initializeGraph({ project, pageParam: "page-2" });

    expect(graph.page_client_id).toBe("page-2");
  });

  it("should include blocks from all pages in blocks map", () => {
    const block1 = createMockBlock("block-1");
    const block2 = createMockBlock("block-2");
    const pages = [
      createMockPage("page-1", 0, [block1]),
      createMockPage("page-2", 1, [block2]),
    ];
    const project = createMockProject(pages);
    const graph = initializeGraph({ project });

    expect(graph.blocks.size).toBe(2);
    expect(graph.blocks.has("block-1")).toBe(true);
    expect(graph.blocks.has("block-2")).toBe(true);
  });

  it("should only include blocks from selected page in block_ids", () => {
    const block1 = createMockBlock("block-1");
    const block2 = createMockBlock("block-2");
    const pages = [
      createMockPage("page-1", 0, [block1]),
      createMockPage("page-2", 1, [block2]),
    ];
    const project = createMockProject(pages);
    const graph = initializeGraph({ project, pageParam: "page-1" });

    expect(graph.block_ids).toEqual(["block-1"]);
    expect(graph.block_ids).not.toContain("block-2");
  });

  it("should separate parent and child blocks", () => {
    const parentBlock = createMockBlock("parent-1");
    const childBlock = createMockBlock("child-1", "parent-1");
    const pages = [createMockPage("page-1", 0, [parentBlock, childBlock])];
    const project = createMockProject(pages);
    const graph = initializeGraph({ project });

    expect(graph.block_ids).toEqual(["parent-1"]);
    expect(graph.block_children.get("parent-1")).toEqual(["child-1"]);
  });

  it("should handle multiple children for same parent", () => {
    const parentBlock = createMockBlock("parent-1");
    const child1 = createMockBlock("child-1", "parent-1");
    const child2 = createMockBlock("child-2", "parent-1");
    const pages = [createMockPage("page-1", 0, [parentBlock, child1, child2])];
    const project = createMockProject(pages);
    const graph = initializeGraph({ project });

    expect(graph.block_children.get("parent-1")).toEqual([
      "child-1",
      "child-2",
    ]);
  });

  it("should include components from all pages", () => {
    const comp1 = createMockComponent("comp-1");
    const comp2 = createMockComponent("comp-2");
    const block1 = createMockBlock("block-1", undefined, [comp1]);
    const block2 = createMockBlock("block-2", undefined, [comp2]);
    const pages = [
      createMockPage("page-1", 0, [block1]),
      createMockPage("page-2", 1, [block2]),
    ];
    const project = createMockProject(pages);
    const graph = initializeGraph({ project });

    expect(graph.components.size).toBe(2);
    expect(graph.components.has("comp-1")).toBe(true);
    expect(graph.components.has("comp-2")).toBe(true);
  });

  it("should only map components for selected page blocks", () => {
    const comp1 = createMockComponent("comp-1");
    const comp2 = createMockComponent("comp-2");
    const block1 = createMockBlock("block-1", undefined, [comp1]);
    const block2 = createMockBlock("block-2", undefined, [comp2]);
    const pages = [
      createMockPage("page-1", 0, [block1]),
      createMockPage("page-2", 1, [block2]),
    ];
    const project = createMockProject(pages);
    const graph = initializeGraph({ project, pageParam: "page-1" });

    expect(graph.block_components.has("block-1")).toBe(true);
    expect(graph.block_components.get("block-1")).toEqual(["comp-1"]);
    expect(graph.block_components.has("block-2")).toBe(false);
  });

  it("should preserve page metadata", () => {
    const page = createMockPage("page-1", 0);
    page.metadata = { custom: "value", theme: "dark" };
    const project = createMockProject([page]);
    const graph = initializeGraph({ project });

    expect(graph.pages.get("page-1")?.metadata).toEqual({
      custom: "value",
      theme: "dark",
    });
  });

  it("should default metadata to empty object if missing", () => {
    const page = createMockPage("page-1", 0);
    delete (page as any).metadata;
    const project = createMockProject([page]);
    const graph = initializeGraph({ project });

    expect(graph.pages.get("page-1")?.metadata).toEqual({});
  });

  it("should remove favorite field from project", () => {
    const project = createMockProject([]);
    (project as any).favorite = true;
    const graph = initializeGraph({ project });

    expect((graph as any).favorite).toBeUndefined();
  });

  it("should initialize empty maps for page_owners and page_users", () => {
    const project = createMockProject([]);
    const graph = initializeGraph({ project });

    expect(graph.page_owners).toEqual(new Map());
    expect(graph.page_users).toEqual(new Map());
  });

  it("should set editing_lock to null", () => {
    const project = createMockProject([]);
    const graph = initializeGraph({ project });

    expect(graph.editing_lock).toBeNull();
  });

  it("should handle components with empty components_assets", () => {
    const comp = createMockComponent("comp-1");
    delete (comp as any).components_assets;
    const block = createMockBlock("block-1", undefined, [comp]);
    const page = createMockPage("page-1", 0, [block]);
    const project = createMockProject([page]);
    const graph = initializeGraph({ project });

    expect(graph.components.get("comp-1")?.components_assets).toEqual([]);
  });

  // Legacy projects come back from the API with metadata: null, which used to
  // propagate into the graph and crash the editor on the first width read.
  describe("when the project metadata is null", () => {
    it("defaults the graph metadata instead of propagating null", () => {
      const project = createMockProject([]);
      project.metadata = null;

      const graph = initializeGraph({ project });

      expect(graph.metadata).not.toBeNull();
      expect(graph.metadata.width).toBe(1920);
      expect(graph.metadata.height).toBe(1080);
      expect(graph.metadata.command_mappings).toEqual([]);
      expect(graph.metadata.axis_mappings).toEqual([]);
    });

    it("does not throw when reading dimensions off the graph", () => {
      const page = createMockPage("page-1", 0, []);
      const project = createMockProject([page]);
      project.metadata = null;

      const graph = initializeGraph({ project });

      expect(() => graph.metadata.width / graph.metadata.height).not.toThrow();
    });
  });
});
