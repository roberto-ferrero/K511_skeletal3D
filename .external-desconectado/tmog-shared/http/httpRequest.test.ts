import { describe, expect, it } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";

import { HttpRequest } from "./httpRequest";

function stubbedClient() {
  const http = new HttpRequest("http://test.local");
  const calls: InternalAxiosRequestConfig[] = [];
  http.instance.defaults.adapter = async (config) => {
    calls.push(config as InternalAxiosRequestConfig);
    return {
      data: { ok: true },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    };
  };
  return { http, calls };
}

describe("HttpRequest body defaulting", () => {
  it("post without a body sends an empty JSON object so the request keeps its JSON content type", async () => {
    const { http, calls } = stubbedClient();

    await http.post("/thing");

    // A bodyless axios POST omits Content-Type entirely, which Phoenix answers
    // with 415. Serializing `{}` keeps `application/json` on the request.
    expect(calls[0].data).toBe("{}");
    expect(String(calls[0].headers["Content-Type"])).toContain(
      "application/json",
    );
  });

  it("patch and put default a missing body the same way", async () => {
    const { http, calls } = stubbedClient();

    await http.patch("/thing");
    await http.put("/thing");

    expect(calls[0].data).toBe("{}");
    expect(calls[1].data).toBe("{}");
  });

  it("keeps an explicit body untouched", async () => {
    const { http, calls } = stubbedClient();

    await http.post("/thing", { a: 1 });

    expect(calls[0].data).toBe(JSON.stringify({ a: 1 }));
  });
});
