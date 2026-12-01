import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import AdminLoginPage from "./page";
import AdminLayout from "../layout";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@/components/ui/Toast";
import { AuthProvider } from "@/lib/auth/AuthContext";
import { mfaTokenStore } from "@/lib/auth/mfaTokenStore";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/login",
  useSearchParams: () => ({
    get: (key: string) => (key === "return_to" ? "/sos" : null),
  }),
}));

function renderLoginPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <AdminLoginPage />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("Admin Login Page (/login)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mfaTokenStore.clear();
  });

  it("renders work email and password inputs with correct autocomplete attributes", async () => {
    renderLoginPage();

    const emailInput = screen.getByPlaceholderText("operator@safedate.internal");
    const passwordInput = screen.getByPlaceholderText("Enter your password");
    const submitBtn = screen.getByRole("button", { name: /Sign in/i });

    expect(emailInput).toHaveAttribute("autocomplete", "username");
    expect(passwordInput).toHaveAttribute("autocomplete", "current-password");
    expect(submitBtn).toBeInTheDocument();
  });

  it("shows generic error message on wrong credentials without revealing which field was wrong", async () => {
    renderLoginPage();

    const emailInput = screen.getByPlaceholderText("operator@safedate.internal");
    const passwordInput = screen.getByPlaceholderText("Enter your password");
    const submitBtn = screen.getByRole("button", { name: /Sign in/i });

    fireEvent.change(emailInput, { target: { value: "operator@safedate.internal" } });
    fireEvent.change(passwordInput, { target: { value: "WrongPassword999!" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      const errorRegion = screen.getByRole("alert");
      expect(errorRegion).toHaveTextContent("Email or password is incorrect.");
      expect(errorRegion).not.toHaveTextContent("Email is not registered");
      expect(errorRegion).not.toHaveTextContent("Invalid password");
    });

    // Password must be cleared for security
    expect(passwordInput).toHaveValue("");
    // Email should be retained
    expect(emailInput).toHaveValue("operator@safedate.internal");
  });

  it("shows lockout message with countdown on 423 ACCOUNT_LOCKED", async () => {
    renderLoginPage();

    const emailInput = screen.getByPlaceholderText("operator@safedate.internal");
    const passwordInput = screen.getByPlaceholderText("Enter your password");
    const submitBtn = screen.getByRole("button", { name: /Sign in/i });

    fireEvent.change(emailInput, { target: { value: "locked@safedate.internal" } });
    fireEvent.change(passwordInput, { target: { value: "SecurePassword123!" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("Account Temporarily Locked")).toBeInTheDocument();
      expect(screen.getByText(/Try again in/i)).toBeInTheDocument();
    });

    expect(submitBtn).toBeDisabled();
  });

  it("shows rate limit notification on 429 RATE_LIMITED", async () => {
    renderLoginPage();

    const emailInput = screen.getByPlaceholderText("operator@safedate.internal");
    const passwordInput = screen.getByPlaceholderText("Enter your password");
    const submitBtn = screen.getByRole("button", { name: /Sign in/i });

    fireEvent.change(emailInput, { target: { value: "ratelimit@safedate.internal" } });
    fireEvent.change(passwordInput, { target: { value: "SecurePassword123!" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Too Many Attempts/i)).toBeInTheDocument();
    });
  });

  it("successfully transitions to /login/mfa with token in memory on valid credentials", async () => {
    renderLoginPage();

    const emailInput = screen.getByPlaceholderText("operator@safedate.internal");
    const passwordInput = screen.getByPlaceholderText("Enter your password");
    const submitBtn = screen.getByRole("button", { name: /Sign in/i });

    fireEvent.change(emailInput, { target: { value: "mfa@safedate.internal" } });
    fireEvent.change(passwordInput, { target: { value: "SecurePassword123!" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith(expect.stringContaining("/login/mfa"));
    });

    expect(mfaTokenStore.get()).toBe("mfa_tok_valid_test_token_123");
    expect(localStorage.getItem("mfa_token")).toBeNull();
  });

  it("renders /login cleanly inside AdminLayout wrapped with AuthProvider without throwing AuthProvider error", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <AdminLayout>
              <AdminLoginPage />
            </AdminLayout>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole("button", { name: /Sign in/i })).toBeInTheDocument();
    expect(screen.getByText(/Authorised personnel only. Activity is logged./i)).toBeInTheDocument();
  });
});
