import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  ChannelListResponse,
  CommandResult,
  MessageListResponse,
  ChatChannel,
  ChatAttachment,
  ChatMessage,
  ChatPinnedMessage,
  InboxSummaryResponse,
  PublicChannelEntry,
  ChatUserResult,
  ChannelMemberEntry,
} from "@features/chat/types";

import { apiGet, apiPost, apiPatch, apiPut, apiDelete, http } from "./client";

const BASE = "/api/v1/chat";

export const chatKeys = {
  channels: ["chat", "channels"] as const,
  channel: (id: string) => ["chat", "channels", id] as const,
  messages: (channelId: string) =>
    ["chat", "channels", channelId, "messages"] as const,
  inboxSummary: ["chat", "inbox", "summary"] as const,
  search: (q: string, channelId?: string) =>
    ["chat", "search", q, channelId ?? "all"] as const,
};

export async function getChannels(): Promise<ChannelListResponse> {
  return apiGet<ChannelListResponse>(`${BASE}/channels`);
}

export async function getChannel(id: string): Promise<{ data: ChatChannel }> {
  return apiGet<{ data: ChatChannel }>(`${BASE}/channels/${id}`);
}

export async function createChannel(params: {
  name: string;
  type: "public" | "private";
  description?: string;
  group_id?: string;
  project_id?: string;
  board_id?: string;
}): Promise<{ data: ChatChannel }> {
  return apiPost<{ data: ChatChannel }>(`${BASE}/channels`, {
    channel: params,
  });
}

export async function createDm(params: {
  user_id: string;
}): Promise<{ data: ChatChannel }> {
  return apiPost<{ data: ChatChannel }>(`${BASE}/channels/dm`, params);
}

export async function markChannelRead(
  channelId: string,
  lastMessageId?: string,
): Promise<void> {
  await apiPatch(`${BASE}/channels/${channelId}/read`, {
    message_id: lastMessageId,
  });
}

export async function getMessages(
  channelId: string,
  cursor?: string,
): Promise<MessageListResponse> {
  const url = cursor
    ? `${BASE}/channels/${channelId}/messages?cursor=${encodeURIComponent(cursor)}`
    : `${BASE}/channels/${channelId}/messages`;
  return apiGet<MessageListResponse>(url);
}

export async function getThreadMessages(
  channelId: string,
  threadRootId: string,
  cursor?: string,
): Promise<MessageListResponse> {
  const params = new URLSearchParams({ thread_root_id: threadRootId });
  if (cursor) params.set("cursor", cursor);
  return apiGet<MessageListResponse>(
    `${BASE}/channels/${channelId}/messages?${params.toString()}`,
  );
}

export async function postMessage(
  channelId: string,
  body: string,
  clientRef: string,
  parentId?: string,
  alsoPostToChannel?: boolean,
  attachments?: ChatAttachment[],
): Promise<{ data: ChatMessage }> {
  return apiPost<{ data: ChatMessage }>(
    `${BASE}/channels/${channelId}/messages`,
    {
      body,
      client_ref: clientRef,
      parent_id: parentId,
      also_post_to_channel: alsoPostToChannel,
      attachments,
    },
  );
}

export async function updateChannel(
  channelId: string,
  params: { name?: string; description?: string | null },
): Promise<{ data: ChatChannel }> {
  return apiPatch<{ data: ChatChannel }>(`${BASE}/channels/${channelId}`, {
    channel: params,
  });
}

export async function archiveChannel(channelId: string): Promise<void> {
  await apiPost(`${BASE}/channels/${channelId}/archive`, {});
}

export async function unarchiveChannel(channelId: string): Promise<void> {
  await apiPost(`${BASE}/channels/${channelId}/unarchive`, {});
}

export async function deleteMessage(messageId: string): Promise<void> {
  await apiDelete(`${BASE}/messages/${messageId}`);
}

export async function postAttachment(
  channelId: string,
  file: File,
): Promise<{ data: ChatAttachment }> {
  const form = new FormData();
  form.append("file", file);
  return http.post<{ data: ChatAttachment }>(
    `${BASE}/channels/${channelId}/attachments`,
    form,
  );
}

export async function deleteAttachment(
  channelId: string,
  assetId: string,
): Promise<void> {
  await apiDelete(`${BASE}/channels/${channelId}/attachments/${assetId}`);
}

export async function getPinnedMessages(
  channelId: string,
): Promise<{ data: ChatPinnedMessage[] }> {
  return apiGet<{ data: ChatPinnedMessage[] }>(
    `${BASE}/channels/${channelId}/pinned_messages`,
  );
}

export async function addReaction(
  messageId: string,
  emoji: string,
): Promise<void> {
  await apiPost(`${BASE}/messages/${messageId}/reactions`, { emoji });
}

export async function deleteReaction(
  messageId: string,
  emoji: string,
): Promise<void> {
  await apiDelete(
    `${BASE}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}`,
  );
}

export async function pinMessage(messageId: string): Promise<void> {
  await apiPost(`${BASE}/messages/${messageId}/pin`);
}

export async function unpinMessage(messageId: string): Promise<void> {
  await apiDelete(`${BASE}/messages/${messageId}/pin`);
}

export async function postCommand(
  channelId: string,
  body: string,
): Promise<{ data: CommandResult }> {
  return apiPost<{ data: CommandResult }>(
    `${BASE}/channels/${channelId}/commands`,
    { body },
  );
}

export interface ChatCommand {
  id: string;
  name: string;
  description: string;
  type: "builtin" | "script";
  enabled: boolean;
  config: Record<string, unknown>;
}

export async function getCommands(): Promise<{ data: ChatCommand[] }> {
  return apiGet<{ data: ChatCommand[] }>(`${BASE}/commands`);
}

export async function updateCommandConfig(
  id: string,
  payload: { config: Record<string, unknown>; enabled?: boolean },
): Promise<{ data: ChatCommand }> {
  return apiPut<{ data: ChatCommand }>(
    `${BASE}/commands/${id}/config`,
    payload,
  );
}

export const chatCommandKeys = {
  commands: ["chat", "commands"] as const,
  command: (id: string) => ["chat", "commands", id] as const,
};

export function useCommandsQuery() {
  return useQuery({
    queryKey: chatCommandKeys.commands,
    queryFn: getCommands,
  });
}

export function useUpdateCommandConfigMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { config: Record<string, unknown>; enabled?: boolean };
    }) => updateCommandConfig(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: chatCommandKeys.commands }),
  });
}

export async function getInboxSummary(): Promise<InboxSummaryResponse> {
  return apiGet<InboxSummaryResponse>(`${BASE}/inbox/summary`);
}

export async function getChannelDirectory(): Promise<{
  data: PublicChannelEntry[];
}> {
  return apiGet<{ data: PublicChannelEntry[] }>(`${BASE}/channels/directory`);
}

export async function joinChannel(channelId: string): Promise<void> {
  await apiPost(`${BASE}/channels/${channelId}/join`);
}

export async function leaveChannel(channelId: string): Promise<void> {
  await apiDelete(`${BASE}/channels/${channelId}/leave`);
}

export async function searchChatUsers(
  q: string,
): Promise<{ data: ChatUserResult[] }> {
  return apiGet<{ data: ChatUserResult[] }>(
    `${BASE}/users/search?q=${encodeURIComponent(q)}`,
  );
}

export async function getChannelMembers(
  channelId: string,
): Promise<{ data: ChannelMemberEntry[] }> {
  return apiGet<{ data: ChannelMemberEntry[] }>(
    `${BASE}/channels/${channelId}/members`,
  );
}

export async function addChannelMember(
  channelId: string,
  userId: string,
): Promise<void> {
  await apiPost(`${BASE}/channels/${channelId}/members`, { user_id: userId });
}

export async function removeChannelMember(
  channelId: string,
  userId: string,
): Promise<void> {
  await apiDelete(`${BASE}/channels/${channelId}/members/${userId}`);
}

export async function getChannelsByContext(
  params: { board_id: string } | { project_id: string },
): Promise<{ data: ChatChannel[] }> {
  const query = new URLSearchParams(
    params as Record<string, string>,
  ).toString();
  return apiGet<{ data: ChatChannel[] }>(`${BASE}/channels?${query}`);
}

export async function searchMessages(
  q: string,
  channelId?: string,
): Promise<MessageListResponse> {
  const params = new URLSearchParams({ q });
  if (channelId) params.set("channel_id", channelId);
  return apiGet<MessageListResponse>(`${BASE}/search?${params.toString()}`);
}

export function useChannelsQuery() {
  return useQuery({
    queryKey: chatKeys.channels,
    queryFn: getChannels,
  });
}

export function useChannelQuery(id: string) {
  return useQuery({
    queryKey: chatKeys.channel(id),
    queryFn: () => getChannel(id),
  });
}

export function useInboxSummaryQuery() {
  return useQuery({
    queryKey: chatKeys.inboxSummary,
    queryFn: getInboxSummary,
  });
}

export function useMarkReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markChannelRead,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: chatKeys.channels }),
  });
}

export function useCreateChannelMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createChannel,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: chatKeys.channels }),
  });
}

export function useSearchQuery(q: string, channelId?: string) {
  return useQuery({
    queryKey: chatKeys.search(q, channelId),
    queryFn: () => searchMessages(q, channelId),
    enabled: q.trim().length > 0,
  });
}
