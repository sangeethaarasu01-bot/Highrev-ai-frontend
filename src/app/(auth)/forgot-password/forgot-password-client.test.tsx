import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ForgotPasswordClient } from "./forgot-password-client";

vi.mock("@/lib/api/auth", () => ({
  forgotPassword: vi.fn().mockResolvedValue({}),
}));

describe("ForgotPasswordClient", () => {
  it("submits email and shows acknowledgement", async () => {
    render(<ForgotPasswordClient />);
    await userEvent.type(screen.getByLabelText(/work email/i), "user@example.com");
    await userEvent.click(screen.getByRole("button", { name: /send reset link/i }));
    expect(
      await screen.findByText(/If an account exists for that email/i),
    ).toBeTruthy();
  });
});