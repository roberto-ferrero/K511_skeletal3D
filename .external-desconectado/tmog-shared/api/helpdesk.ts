import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { apiGet, apiPost, apiPatch, apiPut } from "./client";
import type { TaskDoc } from "./kanban";

export type HelpdeskAttachment = {
  id: string;
  url: string;
  file_name: string;
  content_type: string;
  file_size: number;
};

export type TaskSection = { id: string; label: string };

export type HelpdeskContext = { task_sections: TaskSection[] };

export type Ticket = {
  id: string;
  title: string;
  description: string | null;
  priority: 1 | 2 | 3 | null;
  state: "todo" | "in_progress" | "done";
  section: string | null;
  board_id: string;
  tags: Array<{ id: string; name: string; color: string }>;
  assignee: { id: string; name: string } | null;
  creator: { id: string; name: string } | null;
  attachments: HelpdeskAttachment[];
  updated_at: string;
  inserted_at: string;
  is_helpdesk_admin: boolean;
  is_creator: boolean;
};

export type Comment = {
  id: string;
  content: string;
  content_doc?: TaskDoc | null;
  author_type: "user" | "system";
  author: { id: string; name: string } | null;
  is_author_admin: boolean;
  attachments: HelpdeskAttachment[];
  inserted_at: string;
};

export type CommentsResponse = { data: Comment[] };

export type CreateTicketParams = {
  title: string;
  description?: string;
  tag_ids?: string[];
  section?: string | null;
  route?: string | null;
  attachment_ids?: string[];
};

export type AddCommentParams = {
  content: string;
  content_doc?: TaskDoc | null;
  attachment_ids?: string[];
};

export type UpdateTicketParams = {
  title?: string;
  description?: string;
  priority?: 1 | 2 | 3 | null;
  tag_ids?: string[];
  state?: "todo" | "in_progress" | "done";
  assignee_id?: string | null;
  section?: string | null;
};

export type TicketFilters = {
  state?: "todo" | "in_progress" | "done";
  priority?: 1 | 2 | 3;
  assignee_id?: string;
  section?: string;
};

export type TicketsResponse = {
  data: Ticket[];
  meta: {
    total_count: number;
    current_page: number;
    total_pages: number;
    per_page: number;
    has_next_page: boolean;
    has_previous_page: boolean;
    is_helpdesk_admin: boolean;
  };
};

export async function getTickets(
  page = 1,
  pageSize = 20,
  filters: TicketFilters = {},
): Promise<TicketsResponse> {
  const params = new URLSearchParams();
  params.set("page[number]", String(page));
  params.set("page[size]", String(pageSize));

  if (filters.state !== undefined) params.set("filter[state]", filters.state);
  if (filters.priority !== undefined)
    params.set("filter[priority]", String(filters.priority));
  if (filters.assignee_id !== undefined)
    params.set("filter[assignee_id]", filters.assignee_id);
  if (filters.section !== undefined)
    params.set("filter[section]", filters.section);

  return apiGet<TicketsResponse>(
    `/api/v1/helpdesk/tickets?${params.toString()}`,
  );
}

export async function getTicket(id: string): Promise<{ data: Ticket }> {
  return apiGet<{ data: Ticket }>(`/api/v1/helpdesk/tickets/${id}`);
}

export async function createTicket(
  params: CreateTicketParams,
): Promise<{ data: Ticket }> {
  return apiPost<{ data: Ticket }>("/api/v1/helpdesk/tickets", params);
}

export async function updateTicket(
  id: string,
  params: UpdateTicketParams,
): Promise<{ data: Ticket }> {
  return apiPatch(`/api/v1/helpdesk/tickets/${id}`, params);
}

export async function getHelpdeskAdmins(): Promise<{
  data: Array<{ id: string; name: string; email: string }>;
}> {
  return apiGet("/api/v1/helpdesk/admins");
}

export async function getHelpdeskConfig(): Promise<{
  data: { board_id: string } | null;
}> {
  return apiGet("/api/v1/helpdesk/config");
}

export async function setHelpdeskConfig(
  board_id: string,
): Promise<{ data: { board_id: string } }> {
  return apiPut("/api/v1/helpdesk/config", { board_id });
}

export async function updateTicketState(
  id: string,
  state: string,
): Promise<{ data: Ticket }> {
  return apiPatch<{ data: Ticket }>(`/api/v1/helpdesk/tickets/${id}`, {
    state,
  });
}

export async function getTicketComments(
  ticketId: string,
): Promise<CommentsResponse> {
  return apiGet<CommentsResponse>(
    `/api/v1/helpdesk/tickets/${ticketId}/comments`,
  );
}

export async function addTicketComment(
  ticketId: string,
  params: AddCommentParams,
): Promise<{ data: Comment }> {
  return apiPost<{ data: Comment }>(
    `/api/v1/helpdesk/tickets/${ticketId}/comments`,
    params,
  );
}

export async function uploadHelpdeskFile(
  file: File,
): Promise<HelpdeskAttachment> {
  const form = new FormData();
  form.append("file", file);
  const res = await apiPost<{ data: HelpdeskAttachment }>(
    "/api/v1/helpdesk/uploads",
    form,
  );
  return res.data;
}

export async function getHelpdeskTags(): Promise<{
  data: Array<{ id: string; name: string; color: string }>;
}> {
  return apiGet("/api/v1/helpdesk/tags");
}

export function useTickets(
  page = 1,
  pageSize = 20,
  filters: TicketFilters = {},
) {
  return useQuery({
    queryKey: ["helpdesk", "tickets", page, pageSize, filters],
    queryFn: () => getTickets(page, pageSize, filters),
  });
}

export function useTicket(id: string | undefined) {
  return useQuery({
    queryKey: ["helpdesk", "ticket", id],
    queryFn: () => getTicket(id!),
    enabled: Boolean(id),
  });
}

export function useCreateTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTicket,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["helpdesk", "tickets"] });
    },
  });
}

export function useUpdateTicket(ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: UpdateTicketParams) => updateTicket(ticketId, params),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["helpdesk", "ticket", ticketId],
      });
      void queryClient.invalidateQueries({ queryKey: ["helpdesk", "tickets"] });
    },
  });
}

export function useUpdateTicketState(ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (state: string) => updateTicketState(ticketId, state),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["helpdesk", "ticket", ticketId],
      });
      void queryClient.invalidateQueries({ queryKey: ["helpdesk", "tickets"] });
    },
  });
}

export function useHelpdeskAdmins(enabled: boolean) {
  return useQuery({
    queryKey: ["helpdesk", "admins"],
    queryFn: getHelpdeskAdmins,
    enabled,
    staleTime: 5 * 60 * 1000,
    select: (res) => res.data,
  });
}

export function useTicketComments(ticketId: string) {
  return useQuery({
    queryKey: ["helpdesk", "comments", ticketId],
    queryFn: () => getTicketComments(ticketId),
    enabled: Boolean(ticketId),
    refetchOnWindowFocus: true,
  });
}

export function useAddTicketComment(ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: AddCommentParams) =>
      addTicketComment(ticketId, params),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["helpdesk", "comments", ticketId],
      });
    },
  });
}

export function useHelpdeskTags() {
  return useQuery({
    queryKey: ["helpdesk", "tags"],
    queryFn: getHelpdeskTags,
    staleTime: 5 * 60 * 1000,
    select: (res) => res.data,
  });
}

export async function getHelpdeskContext() {
  return apiGet<{ data: HelpdeskContext }>("/api/v1/helpdesk/context");
}

export function useHelpdeskContext() {
  return useQuery({
    queryKey: ["helpdesk", "context"],
    queryFn: getHelpdeskContext,
    staleTime: 5 * 60 * 1000,
    select: (res) => res.data,
  });
}

// Deprecated — use useTickets. Kept for backwards compatibility during migration.
export function useMyTickets(page = 1) {
  return useTickets(page);
}
