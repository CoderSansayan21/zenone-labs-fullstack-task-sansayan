import { describe, expect, it } from "vitest";
import { parseTaskSearchParams, serializeTaskSearchParams } from "./search-params";

describe("task search params", () => {
  it("uses safe defaults", () => { expect(parseTaskSearchParams(new URLSearchParams())).toEqual({ status: undefined, search: undefined, page: 1, sortBy: "createdAt", order: "desc", scope: "mine" }); });
  it("falls back for invalid values", () => { expect(parseTaskSearchParams(new URLSearchParams("status=bad&sortBy=password&order=sideways&page=0&scope=other"))).toMatchObject({ page: 1, sortBy: "createdAt", order: "desc", scope: "mine" }); });
  it("serializes non-default state and omits defaults", () => { expect(serializeTaskSearchParams({ status: undefined, search: undefined, page: 1, sortBy: "createdAt", order: "desc", scope: "mine" })).toBe(""); expect(serializeTaskSearchParams({ status: "COMPLETED", search: "review", page: 2, sortBy: "title", order: "asc", scope: "all" })).toBe("status=COMPLETED&search=review&page=2&sortBy=title&order=asc&scope=all"); });
});
