import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "./client";

export interface BillingAddress {
  street?: string | null;
  city?: string | null;
  postal_code?: string | null;
  country?: string | null;
}

export interface SubscriptionPromotion {
  id: string;
  plan_id: string;
  discount_percent: number;
  duration_months: number;
  starts_at: string;
  ends_at: string;
  active: boolean;
  promotional_price_cents: number;
}

export interface SubscriptionPlan {
  id: string;
  tier: string;
  slug: string;
  name: string;
  marketing_name: string;
  description: string | null;
  amount_cents: number;
  currency: string;
  interval: string;
  sort_order: number;
  active: boolean;
  active_promotion?: SubscriptionPromotion | null;
}

export interface Subscription {
  id: string;
  status:
    | "active"
    | "past_due"
    | "canceled"
    | "trialing"
    | "paused"
    | "suspended";
  current_plan: SubscriptionPlan;
  pending_plan: SubscriptionPlan | null;
  current_period_end: string | null;
  grace_period_ends_at: string | null;
  available_plans: SubscriptionPlan[];
  can_change_plan: boolean;
}

export interface PaymentConfiguration {
  id: string;
  user_id: string;
  enabled: boolean;
  legal_name: string | null;
  iban: string | null;
  tax_id: string | null;
  billing_address: BillingAddress | null;
  verification_status: "incomplete" | "ready" | "blocked";
  verified_at: string | null;
  editor_type: "autonomo" | "laboral";
  self_billing: boolean;
  tax_residence_country: string;
  inserted_at: string;
  updated_at: string;
}

export interface RevealedPaymentConfiguration {
  iban: string;
  tax_id: string;
}

export interface EditorPayoutLineItem {
  id: string;
  description: string;
  amount_cents: number;
  currency: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  series: "income" | "expense";
  issued_at: string;
  tax_base_cents: number;
  tax_rate: number | null;
  tax_cents: number;
  irpf_rate: number | null;
  irpf_cents: number;
  net_cents: number;
  total_cents: number;
  currency: string;
  pdf_url: string | null;
  tax_unconfirmed: boolean;
  verifactu: {
    mode: string;
    qr_payload: string | null;
    verification_text: string | null;
    aeat_submission_status:
      | "pending"
      | "submitted"
      | "accepted"
      | "rejected"
      | "skipped";
    aeat_submitted_at: string | null;
    note?: string;
  } | null;
}

export interface EditorPayout {
  id: string;
  user_id: string;
  period_start: string;
  period_end: string;
  status: "draft" | "approved" | "paid" | "cancelled";
  base_cents: number;
  irpf_rate: number | null;
  irpf_cents: number;
  net_cents: number;
  total_cents: number;
  currency: string;
  line_items: EditorPayoutLineItem[];
  invoice: Invoice | null;
}

export interface InfrastructureCost {
  id: string;
  provider: string;
  category: "server" | "ip" | "domain" | "storage" | "email" | "other";
  resource_name: string;
  description: string | null;
  amount_cents: number;
  currency: string;
  recurrence: "one_time" | "monthly" | "annual";
  period_start: string | null;
  period_end: string | null;
  external_resource_id: string | null;
  active: boolean;
}

export interface InfrastructureCostPayload {
  provider: string;
  category: InfrastructureCost["category"];
  resource_name: string;
  description?: string | null;
  amount_cents: number;
  currency: string;
  recurrence: InfrastructureCost["recurrence"];
  period_start?: string | null;
  period_end?: string | null;
  external_resource_id?: string | null;
  active?: boolean;
}

const BASE = "/api/v1/finance";

export function useSubscriptionPlans(params?: { active?: boolean }) {
  return useQuery({
    queryKey: ["finance", "subscription-plans", params],
    queryFn: async () => {
      const res = await apiGet<{ data: SubscriptionPlan[] }>(
        `${BASE}/subscription-plans`,
        { params },
      );
      return res.data;
    },
  });
}

export function useMySubscription() {
  return useQuery({
    queryKey: ["finance", "subscription", "me"],
    queryFn: async () => {
      const res = await apiGet<{ data: Subscription }>(
        `${BASE}/subscriptions/me`,
      );
      return res.data;
    },
  });
}

export function useCreateCheckoutSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { plan_id: string; promotion_id?: string }) => {
      const res = await apiPost<{ data: { checkout_url?: string } }>(
        `${BASE}/checkout-sessions`,
        body,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["finance", "subscription", "me"],
      });
    },
  });
}

export function useChangePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { plan_id: string }) => {
      const res = await apiPost<{ data: Subscription }>(
        `${BASE}/subscriptions/change-plan`,
        body,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["finance", "subscription", "me"],
      });
    },
  });
}

export function useCancelSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await apiDelete<{ data: Subscription }>(
        `${BASE}/subscriptions/me`,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["finance", "subscription", "me"],
      });
    },
  });
}

export function usePaymentConfigurations() {
  return useQuery({
    queryKey: ["finance", "payment-configurations"],
    queryFn: async () => {
      const res = await apiGet<{ data: PaymentConfiguration[] }>(
        `${BASE}/payment-configurations`,
      );
      return res.data;
    },
  });
}

export function usePaymentConfiguration(userId: string) {
  return useQuery({
    queryKey: ["finance", "payment-configurations", userId],
    queryFn: async () => {
      const res = await apiGet<{ data: PaymentConfiguration }>(
        `${BASE}/payment-configurations/${userId}`,
      );
      return res.data;
    },
    enabled: !!userId,
  });
}

export function useEditorPayouts(filters?: Record<string, string>) {
  return useQuery({
    queryKey: ["finance", "payouts", filters],
    queryFn: async () => {
      const res = await apiGet<{ data: EditorPayout[] }>(`${BASE}/payouts`, {
        params: filters,
      });
      return res.data;
    },
  });
}

export function useEditorPayout(id: string) {
  return useQuery({
    queryKey: ["finance", "payouts", id],
    queryFn: async () => {
      const res = await apiGet<{ data: EditorPayout }>(`${BASE}/payouts/${id}`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useApprovePayout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiPost<{ data: EditorPayout }>(
        `${BASE}/payouts/${id}/approve`,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["finance", "payouts"] });
    },
  });
}

export function useInfrastructureCosts(filters?: Record<string, string>) {
  return useQuery({
    queryKey: ["finance", "infrastructure-costs", filters],
    queryFn: async () => {
      const res = await apiGet<{ data: InfrastructureCost[] }>(
        `${BASE}/infrastructure-costs`,
        { params: filters },
      );
      return res.data;
    },
  });
}

export function useInfrastructureCost(id: string) {
  return useQuery({
    queryKey: ["finance", "infrastructure-costs", id],
    queryFn: async () => {
      const res = await apiGet<{ data: InfrastructureCost }>(
        `${BASE}/infrastructure-costs/${id}`,
      );
      return res.data;
    },
    enabled: !!id,
  });
}

export function useCreateInfrastructureCost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: InfrastructureCostPayload) => {
      const res = await apiPost<{ data: InfrastructureCost }>(
        `${BASE}/infrastructure-costs`,
        payload,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["finance", "infrastructure-costs"],
      });
    },
  });
}

export function useUpdateInfrastructureCost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: InfrastructureCostPayload & { id: string }) => {
      const res = await apiPatch<{ data: InfrastructureCost }>(
        `${BASE}/infrastructure-costs/${id}`,
        payload,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["finance", "infrastructure-costs"],
      });
    },
  });
}

export function useDeleteInfrastructureCost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiDelete(`${BASE}/infrastructure-costs/${id}`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["finance", "infrastructure-costs"],
      });
    },
  });
}

export interface PlatformFiscalSettings {
  id: string;
  legal_name: string | null;
  tax_id: string | null;
  country: string;
  fiscal_address: Record<string, string> | null;
  verifactu_enabled: boolean;
  verifactu_mode: "non_verifactu" | "verifactu" | "verifactu_plus";
}

export interface InvoiceListItem {
  id: string;
  invoice_number: string;
  series: "income" | "expense";
  issued_at: string;
  total_cents: number;
  currency: string;
  aeat_submission_status:
    | "pending"
    | "submitted"
    | "accepted"
    | "rejected"
    | "skipped";
}

export function useFiscalSettings() {
  return useQuery({
    queryKey: ["finance", "fiscal-settings"],
    queryFn: async () => {
      const res = await apiGet<{ data: PlatformFiscalSettings }>(
        `${BASE}/fiscal-settings`,
      );
      return res.data;
    },
  });
}

export function useUpdateFiscalSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<PlatformFiscalSettings>) => {
      const res = await apiPut<{ data: PlatformFiscalSettings }>(
        `${BASE}/fiscal-settings`,
        body,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["finance", "fiscal-settings"] });
    },
  });
}

export function useBillingPortalSession() {
  return useMutation({
    mutationFn: async () => {
      const res = await apiPost<{ data: { url: string } }>(
        `${BASE}/billing-portal-sessions`,
        {},
      );
      return res.data;
    },
  });
}

export function useCreatePayout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      editor_id: string;
      period_start: string;
      period_end: string;
    }) => {
      const res = await apiPost<{ data: EditorPayout }>(
        `${BASE}/payouts`,
        body,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["finance", "payouts"] });
    },
  });
}

export function useMarkPayoutPaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiPost<{ data: EditorPayout }>(
        `${BASE}/payouts/${id}/mark-paid`,
        {},
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["finance", "payouts"] });
    },
  });
}

export function useCancelPayout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiDelete(`${BASE}/payouts/${id}`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["finance", "payouts"] });
    },
  });
}

export function useInvoices(filters?: { series?: string }) {
  return useQuery({
    queryKey: ["finance", "invoices", filters],
    queryFn: async () => {
      const params = filters
        ? (Object.fromEntries(
            Object.entries(filters).filter(([, v]) => v != null),
          ) as Record<string, string>)
        : undefined;
      const res = await apiGet<{ data: InvoiceListItem[] }>(
        `${BASE}/invoices`,
        { params },
      );
      return res.data;
    },
  });
}

export function useInvoice(id: string) {
  return useQuery({
    queryKey: ["finance", "invoices", id],
    queryFn: async () => {
      const res = await apiGet<{ data: Invoice }>(`${BASE}/invoices/${id}`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useCreatePaymentConfiguration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      payload: Pick<
        PaymentConfiguration,
        "legal_name" | "editor_type" | "self_billing" | "tax_residence_country"
      >,
    ) => {
      const res = await apiPost<{ data: PaymentConfiguration }>(
        `${BASE}/payment-configurations`,
        payload,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["finance", "payment-configurations"],
      });
    },
  });
}

export function useUpdatePaymentConfiguration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      user_id,
      ...body
    }: Partial<PaymentConfiguration> & { user_id: string }) => {
      const res = await apiPatch<{ data: PaymentConfiguration }>(
        `${BASE}/payment-configurations/${user_id}`,
        body,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["finance", "payment-configurations"],
      });
    },
  });
}

export function useDeletePaymentConfiguration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      await apiDelete(`${BASE}/payment-configurations/${userId}`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["finance", "payment-configurations"],
      });
    },
  });
}

export function useRevealPaymentConfiguration() {
  return useMutation({
    mutationFn: async (userId: string) => {
      const res = await apiPost<RevealedPaymentConfiguration>(
        `${BASE}/payment-configurations/${userId}/reveal`,
      );
      return res;
    },
  });
}

export function useCreateSubscriptionPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<SubscriptionPlan>) => {
      const res = await apiPost<{ data: SubscriptionPlan }>(
        `${BASE}/subscription-plans`,
        body,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["finance", "subscription-plans"],
      });
    },
  });
}

export function useUpdateSubscriptionPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...body
    }: Partial<SubscriptionPlan> & { id: string }) => {
      const res = await apiPatch<{ data: SubscriptionPlan }>(
        `${BASE}/subscription-plans/${id}`,
        body,
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["finance", "subscription-plans"],
      });
    },
  });
}

export function useDeleteSubscriptionPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiDelete(`${BASE}/subscription-plans/${id}`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["finance", "subscription-plans"],
      });
    },
  });
}

export function formatCents(
  cents: number | undefined | null,
  currency = "EUR",
): string {
  if (cents == null) return "—";
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

// ── Dashboard / Phase 2 ─────────────────────────────────────────────────────

export interface DashboardFilters {
  from?: string;
  to?: string;
  direction?: "income" | "expense";
  category?: "subscription" | "editor_payout" | "infrastructure";
  user_id?: string;
  project_id?: string;
}

export interface IncomeSeries {
  date: string;
  amount_cents: number;
}

export interface ExpenseSeries {
  date: string;
  amount_cents: number;
  by_category: Record<string, number>;
  infrastructure_by_provider: Record<string, number>;
  infrastructure_by_category: Record<string, number>;
}

export interface DashboardSummary {
  total_income_cents: number;
  total_expense_cents: number;
  margin_cents: number;
  margin_percent: number;
}

export interface DashboardData {
  period: { from: string; to: string };
  summary: DashboardSummary;
  income_series: IncomeSeries[];
  expense_series: ExpenseSeries[];
  active_subscriptions: number;
  mrr_cents: number;
}

export interface ForecastData {
  mrr_cents: number;
  mrr_by_plan: Record<string, number>;
  projected_editor_payouts_cents: number;
  projected_infrastructure_cents: number;
  projected_margin_cents: number;
  confidence: string;
  notes: string[];
}

export interface ProjectProfitability {
  project_id: string;
  total_expense_cents: number;
  transaction_count: number;
}

export function useDashboard(filters: DashboardFilters = {}) {
  return useQuery({
    queryKey: ["finance", "dashboard", filters],
    queryFn: async () => {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v != null && v !== ""),
      ) as Record<string, string>;
      const res = await apiGet<{ data: DashboardData }>(`${BASE}/dashboard`, {
        params,
      });
      return res.data;
    },
  });
}

export function useForecasts() {
  return useQuery({
    queryKey: ["finance", "forecasts"],
    queryFn: async () => {
      const res = await apiGet<{ data: ForecastData }>(`${BASE}/forecasts`);
      return res.data;
    },
  });
}

export function useByProject(filters: { from?: string; to?: string } = {}) {
  return useQuery({
    queryKey: ["finance", "by-project", filters],
    queryFn: async () => {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v != null),
      ) as Record<string, string>;
      const res = await apiGet<{ data: ProjectProfitability[] }>(
        `${BASE}/reports/by-project`,
        {
          params,
        },
      );
      return res.data;
    },
  });
}

export function getExportCsvUrl(filters: DashboardFilters = {}): string {
  const params = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v != null && v !== "") as [
      string,
      string,
    ][],
  );
  const qs = params.toString();
  return `${BASE}/reports/export.csv${qs ? `?${qs}` : ""}`;
}
