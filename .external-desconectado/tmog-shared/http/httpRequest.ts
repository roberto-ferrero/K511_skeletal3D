import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";

function normalizeBaseURL(url: string | undefined): string {
  if (!url) return "";
  return url.replace(/\/$/, "");
}

export class HttpRequest {
  private readonly client: AxiosInstance;

  constructor(baseURL?: string) {
    const fromEnv = normalizeBaseURL(import.meta.env.VITE_API_BASE_URL);
    this.client = axios.create({
      baseURL: baseURL ?? fromEnv,
      withCredentials: true,
      headers: {
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    this.setupCsrf();
  }

  get instance(): AxiosInstance {
    return this.client;
  }

  private setupCsrf(): void {
    this.client.interceptors.request.use((config) => {
      const token = document.head.querySelector<HTMLMetaElement>(
        'meta[name="csrf-token"]',
      );
      if (token?.content) {
        config.headers.set("X-CSRF-TOKEN", token.content);
      }
      return config;
    });
  }

  async get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const { data } = await this.client.get<T>(url, config);
    return data;
  }

  async post<T = unknown>(
    url: string,
    body?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const { data } = await this.client.post<T>(url, body ?? {}, config);
    return data;
  }

  async patch<T = unknown>(
    url: string,
    body?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const { data } = await this.client.patch<T>(url, body ?? {}, config);
    return data;
  }

  async put<T = unknown>(
    url: string,
    body?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const { data } = await this.client.put<T>(url, body ?? {}, config);
    return data;
  }

  async delete<T = unknown>(
    url: string,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const { data } = await this.client.delete<T>(url, config);
    return data;
  }
}

export const http = new HttpRequest();
