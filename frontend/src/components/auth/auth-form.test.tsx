import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { render } from "@/test/test-utils";

const { loginMock } = vi.hoisted(() => ({ loginMock: vi.fn() }));
vi.mock("@/lib/auth/auth-provider", () => ({ useAuth: () => ({ login: loginMock, register: vi.fn(), logout: vi.fn(), user: null, status: "unauthenticated" }) }));
import { AuthForm } from "./auth-form";

describe("AuthForm", () => {
  it("shows field errors for an empty login", async () => { render(<AuthForm mode="login" />); fireEvent.click(screen.getByRole("button", { name: "Sign in" })); expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument(); expect(screen.getByText("Enter your password.")).toBeInTheDocument(); });
  it("shows the normal form error for invalid credentials", async () => { loginMock.mockRejectedValueOnce(new ApiError(401, ["Invalid email or password"])); render(<AuthForm mode="login" />); fireEvent.change(screen.getByLabelText("Email"), { target: { value: "demo@example.com" } }); fireEvent.change(screen.getByLabelText("Password"), { target: { value: "bad" } }); fireEvent.click(screen.getByRole("button", { name: "Sign in" })); expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password"); });
});
