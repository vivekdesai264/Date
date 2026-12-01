import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import MfaPage from "./page";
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
  useSearchParams: () => ({
    get: (key: string) => (key === "return_to" ? "/sos" : null),
  }),
}));

function renderMfaPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <MfaPage />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("Admin MFA Verification Page (/login/mfa)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mfaTokenStore.set("mfa_tok_valid_test_token_123");
  });

  it("renders 6-digit OTP inputs and recovery code toggle", () => {
    renderMfaPage();

    expect(screen.getByText(/Two-Factor Auth/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Digit 1 of 6")).toBeInTheDocument();
    expect(screen.getByText(/Use a recovery code instead/i)).toBeInTheDocument();
  });

  it("shows inline error when incorrect OTP code is entered", async () => {
    renderMfaPage();

    for (let i = 1; i <= 6; i++) {
      fireEvent.change(screen.getByLabelText(`Digit ${i} of 6`), { target: { value: "1" } });
    }

    const verifyBtn = screen.getByRole("button", { name: /Verify & Continue/i });
    fireEvent.click(verifyBtn);

    await waitFor(() => {
      expect(screen.getByText(/Invalid code/i)).toBeInTheDocument();
    });
  });

  it("switches to recovery code mode and accepts backup code", async () => {
    renderMfaPage();

    const switchBtn = screen.getByText(/Use a recovery code instead/i);
    fireEvent.click(switchBtn);

    const recoveryInput = screen.getByPlaceholderText("RECOVERY-XXXX-XXXX");
    expect(recoveryInput).toBeInTheDocument();

    fireEvent.change(recoveryInput, { target: { value: "RECOVERY-1234-5678" } });

    const verifyBtn = screen.getByRole("button", { name: /Verify & Continue/i });
    fireEvent.click(verifyBtn);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/sos");
    });
  });

  it("handles expired MFA token and displays message", async () => {
    mfaTokenStore.set("mfa_tok_expired");
    renderMfaPage();

    for (let i = 1; i <= 6; i++) {
      fireEvent.change(screen.getByLabelText(`Digit ${i} of 6`), { target: { value: "5" } });
    }

    const verifyBtn = screen.getByRole("button", { name: /Verify & Continue/i });
    fireEvent.click(verifyBtn);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/session expired/i);
    });
  });
});
