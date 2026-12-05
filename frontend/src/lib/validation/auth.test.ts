import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./auth";

describe("auth schemas", () => {
  it("enforces register password rules", () => { const base = { name: "Demo", email: "demo@example.com" }; expect(registerSchema.safeParse({ ...base, password: "short1" }).success).toBe(false); expect(registerSchema.safeParse({ ...base, password: "longpassword" }).success).toBe(false); expect(registerSchema.safeParse({ ...base, password: "12345678" }).success).toBe(false); expect(registerSchema.safeParse({ ...base, password: "Password1" }).success).toBe(true); });
  it("validates email and requires login password", () => { expect(loginSchema.safeParse({ email: "bad", password: "x" }).success).toBe(false); expect(loginSchema.safeParse({ email: "demo@example.com", password: "" }).success).toBe(false); expect(loginSchema.safeParse({ email: "demo@example.com", password: "x" }).success).toBe(true); });
});
