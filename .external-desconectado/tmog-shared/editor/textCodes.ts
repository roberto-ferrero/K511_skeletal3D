import { fetchDriveNodes, type DriveNode } from "@shared/api/drive";
import { getChannels, searchChatUsers } from "@shared/api/chat";
import { fetchGroups } from "@shared/api/groups";
import { apiGet } from "@shared/api/client";

type ChannelHit = {
  id: string;
  name: string;
  slug: string;
};

export type TextCodeTrigger = "@" | "#" | "!" | "[[";

export type TextCodeAtom =
  | "userMention"
  | "groupMention"
  | "channelLink"
  | "driveNodeLink"
  | "taskLink";

export type TextCodeItem = {
  id: string;
  kind: "user" | "group" | "channel" | "node" | "task";
  label: string;
  hint?: string;
  atom: TextCodeAtom;
  attrs: Record<string, string | number>;
  chatText: string;
};

export type TextCodeContext = {
  trigger: TextCodeTrigger;
  query: string;
  tokenStart: number;
};

export type TextCodeContextOptions = {
  /** Chat only allows `!` + digits; composer also allows title search after `!`. */
  taskTriggerMode?: "chat" | "composer";
};

type TaskRow = {
  id: string;
  number: number;
  title: string;
  board_id: string;
  board_name: string;
};

export function getTextCodeContext(
  text: string,
  cursorPos: number,
  options?: TextCodeContextOptions,
): TextCodeContext | null {
  const before = text.slice(0, cursorPos);
  const wikiAt = before.lastIndexOf("[[");
  if (wikiAt !== -1) {
    const boundaryOk = wikiAt === 0 || /\s/.test(before[wikiAt - 1] ?? "");
    const inner = before.slice(wikiAt + 2);
    if (boundaryOk && !inner.includes("]") && !inner.includes("\n")) {
      return { trigger: "[[", query: inner, tokenStart: wikiAt };
    }
  }

  for (let i = cursorPos - 1; i >= 0; i--) {
    const ch = text[i];
    if (ch === "@" || ch === "#" || ch === "!") {
      const prev = i > 0 ? text[i - 1] : "";
      if (prev !== "" && !/\s/.test(prev)) return null;
      const query = text.slice(i + 1, cursorPos);
      if (ch === "!") {
        if (/\s/.test(query)) return null;
        const mode = options?.taskTriggerMode ?? "chat";
        if (mode === "chat" && !/^\d*$/.test(query)) return null;
      }
      if ((ch === "@" || ch === "#") && /\s/.test(query)) return null;
      return {
        trigger: ch,
        query,
        tokenStart: i,
      };
    }
    if (ch === " " || ch === "\n") return null;
  }
  return null;
}

export function filterWikiNodes(
  nodes: DriveNode[],
  mode: "chat" | "composer",
): DriveNode[] {
  if (mode === "composer") return nodes;
  const counts = new Map<string, number>();
  for (const node of nodes) {
    const key = node.name.toLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return nodes.filter((node) => counts.get(node.name.toLowerCase()) === 1);
}

export async function searchTextCodes(
  trigger: TextCodeTrigger,
  query: string,
  options: {
    mode: "chat" | "composer";
    boardId?: string | null;
    channels?: ChannelHit[];
  },
): Promise<TextCodeItem[]> {
  const q = query.trim();
  if (trigger === "@") return searchMentions(q);
  if (trigger === "#") return searchChannels(q, options.channels);
  if (trigger === "!") return searchTasks(q, options);
  return searchNodes(q, options.mode);
}

async function searchMentions(query: string): Promise<TextCodeItem[]> {
  const users = await searchChatUsers(query);
  const userItems = users.data.slice(0, 8).map(
    (user): TextCodeItem => ({
      id: user.id,
      kind: "user",
      label: user.display_name,
      atom: "userMention",
      attrs: { userId: user.id, label: user.display_name },
      chatText: `@${user.display_name}`,
    }),
  );
  if (userItems.length > 0 || query === "") return userItems;

  const groups = await fetchGroups();
  const needle = query.toLowerCase();
  return groups
    .filter((group) => group.name.toLowerCase().includes(needle))
    .slice(0, 8)
    .map(
      (group): TextCodeItem => ({
        id: group.id,
        kind: "group",
        label: group.name,
        atom: "groupMention",
        attrs: { groupId: group.id, label: group.name },
        chatText: `@${group.name}`,
      }),
    );
}

async function searchChannels(
  query: string,
  channels?: ChannelHit[],
): Promise<TextCodeItem[]> {
  const list = channels ?? (await getChannels()).data;
  const needle = query.toLowerCase();
  return list
    .filter(
      (channel: ChannelHit) =>
        channel.name.toLowerCase().includes(needle) ||
        channel.slug.toLowerCase().includes(needle),
    )
    .slice(0, 8)
    .map(
      (channel: ChannelHit): TextCodeItem => ({
        id: channel.id,
        kind: "channel",
        label: `#${channel.slug}`,
        hint: channel.name,
        atom: "channelLink",
        attrs: { channelId: channel.id, label: channel.slug },
        chatText: `#${channel.slug}`,
      }),
    );
}

function taskSearchUrl(
  query: string,
  options: { mode: "chat" | "composer"; boardId?: string | null },
): string | null {
  const q = query.trim();
  if (!q) return null;
  if (options.mode === "chat" && !options.boardId) return null;
  if (options.mode === "chat" && !/^\d+$/.test(q)) return null;

  if (/^\d+$/.test(q)) {
    return `/api/v1/erp/tasks?number=${encodeURIComponent(q)}`;
  }

  const params = new URLSearchParams({ q });
  if (options.boardId) params.set("board_id", options.boardId);
  return `/api/v1/erp/tasks?${params.toString()}`;
}

async function searchTasks(
  query: string,
  options: { mode: "chat" | "composer"; boardId?: string | null },
): Promise<TextCodeItem[]> {
  const url = taskSearchUrl(query, options);
  if (!url) return [];

  const res = await apiGet<{ data: TaskRow[] }>(url);
  const rows =
    options.mode === "chat"
      ? res.data.filter((row) => row.board_id === options.boardId)
      : [...res.data].sort((a, b) => {
          const aHere = a.board_id === options.boardId ? 0 : 1;
          const bHere = b.board_id === options.boardId ? 0 : 1;
          return aHere - bHere;
        });

  return rows.slice(0, 8).map((row) => {
    const label = `${row.board_name} !${row.number}`;
    return {
      id: row.id,
      kind: "task" as const,
      label,
      hint: row.title,
      atom: "taskLink" as const,
      attrs: {
        taskId: row.id,
        number: row.number,
        boardId: row.board_id,
        label,
      },
      chatText: `!${row.number}`,
    };
  });
}

async function searchNodes(
  query: string,
  mode: "chat" | "composer",
): Promise<TextCodeItem[]> {
  if (query === "") return [];
  const res = await fetchDriveNodes({
    q: query,
    scope: "accessible",
    pageSize: 8,
  });
  return filterWikiNodes(res.data, mode)
    .slice(0, 8)
    .map(
      (node): TextCodeItem => ({
        id: node.id,
        kind: "node",
        label: node.name,
        hint: node.type,
        atom: "driveNodeLink",
        attrs: {
          nodeType: node.type,
          nodeId: node.id,
          label: node.name,
        },
        chatText: `[[${node.name}]]`,
      }),
    );
}
