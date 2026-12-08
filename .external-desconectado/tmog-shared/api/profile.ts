import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiGet, apiPatch, apiPost } from "./client";

export type ProfileAddress = {
  street?: string;
  additional?: string;
  city?: string;
  postal_code?: string;
  country?: string;
};

export type ProfileSocialLink = { url: string };

export type Profile = {
  id: string;
  email: string;
  name?: string | null;
  avatar?: string | null;
  address?: ProfileAddress[];
  social_links?: ProfileSocialLink[];
  language?: string | null;
};

export type UpdateProfilePayload = {
  name?: string;
  language?: string | null;
  address?: ProfileAddress[];
  social_links?: ProfileSocialLink[];
};

const PROFILE_ENDPOINT = "/api/v1/accounts/profile";

export function useProfile() {
  return useQuery<Profile>({
    queryKey: ["profile"],
    queryFn: async () => {
      const res = await apiGet<{ data: Profile }>(PROFILE_ENDPOINT);
      return res.data;
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdateProfilePayload) => {
      const res = await apiPatch<{ data: Profile }>(PROFILE_ENDPOINT, {
        user: payload,
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["profile"] });
      void qc.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

export function useUploadAvatar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("avatar", file);
      const res = await apiPost<{ data: Profile }>(
        `${PROFILE_ENDPOINT}/avatar`,
        form,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["profile"] });
      void qc.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

export function useValidateProfile() {
  return useMutation({
    mutationFn: async (payload: UpdateProfilePayload) => {
      await apiPost<{ data: { valid: boolean } }>(
        `${PROFILE_ENDPOINT}/validation`,
        { user: payload },
      );
    },
  });
}
