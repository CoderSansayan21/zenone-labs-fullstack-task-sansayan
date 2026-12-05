import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiFetch, ApiError, registerAuthExpiredHandler } from "./client";
import { clearToken, setToken } from "@/lib/auth/token-storage";

describe("apiFetch", () => {
  beforeEach(() => { clearToken(); vi.restoreAllMocks(); registerAuthExpiredHandler(null); });
  it("sends a bearer token when available", async () => { setToken("token"); const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 })); vi.stubGlobal("fetch", fetchMock); await apiFetch("/tasks"); expect(fetchMock.mock.calls[0][1].headers.get("Authorization")).toBe("Bearer token"); });
  it("parses string and array messages", async () => { for (const message of ["Nope", ["One", "Two"]]) { vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ message }), { status: 400 }))); await expect(apiFetch("/tasks")).rejects.toMatchObject({ status: 400, messages: Array.isArray(message) ? message : [message] }); } });
  it("returns a friendly network error and handles 204", async () => { vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error())); await expect(apiFetch("/tasks")).rejects.toMatchObject({ status: 0, messages: ["Cannot reach the server. Please try again."] }); vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 }))); await expect(apiFetch("/tasks")).resolves.toBeUndefined(); });
  it("notifies auth expiry only for a request that sent a token", async () => { const handler = vi.fn(); registerAuthExpiredHandler(handler); setToken("token"); vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: "Expired" }), { status: 401 }))); await expect(apiFetch("/auth/me")).rejects.toBeInstanceOf(ApiError); expect(handler).toHaveBeenCalledOnce(); registerAuthExpiredHandler(null); vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: "Invalid" }), { status: 401 }))); await expect(apiFetch("/auth/login", { method: "POST", auth: false, body: {} })).rejects.toBeInstanceOf(ApiError); expect(handler).toHaveBeenCalledOnce(); });
});
