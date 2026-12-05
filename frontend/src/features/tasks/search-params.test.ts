import { describe, expect, it } from "vitest";
import { parseTaskSearchParams, serializeTaskSearchParams } from "./search-params";

describe("task search params", () => {
  it("uses safe defaults", () => { expect(parseTaskSearchParams(new URLSearchParams())).toEqual({ status: undefined, search: undefined, page: 1, sortBy: "createdAt", order: "desc", scope: "mine", view: "list" }); });
  it("falls back for invalid values", () => { expect(parseTaskSearchParams(new URLSearchParams("status=bad&sortBy=password&order=sideways&page=0&scope=other"))).toMatchObject({ page: 1, sortBy: "createdAt", order: "desc", scope: "mine" }); });
  it("supports the board view and safely falls back for invalid values", () => { expect(parseTaskSearchParams(new URLSearchParams("view=calendar"))).toMatchObject({ view: "list" }); expect(parseTaskSearchParams(new URLSearchParams("view=board"))).toMatchObject({ view: "board" }); });
  it("serializes non-default state and omits defaults", () => { expect(serializeTaskSearchParams({ status: undefined, search: undefined, page: 1, sortBy: "createdAt", order: "desc", scope: "mine", view: "list" })).toBe(""); expect(serializeTaskSearchParams({ status: "COMPLETED", search: "review", page: 2, sortBy: "title", order: "asc", scope: "all", view: "board" })).toBe("status=COMPLETED&search=review&page=2&sortBy=title&order=asc&scope=all&view=board"); });
});
