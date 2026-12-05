import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import PartnerHomePage from "./partner/page";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@/components/ui/Toast";
import { http, HttpResponse } from "msw";
import { server } from "@/mocks/server";

let mockPartnerRole = "VENUE_OWNER";

vi.mock("@/lib/auth/AuthContext", () => ({
  useAuth: () => ({
    user: {
      id: "usr_v01",
      name: "Ananya Sen",
      role: mockPartnerRole,
      venue_id: "ven_01",
      venue_name: "The Humming Tree Cafe",
    },
    role: mockPartnerRole,
    permissions: [],
    logout: vi.fn(),
    setSession: vi.fn(),
  }),
}));

function renderPartnerHome() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <PartnerHomePage />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("Stage 2: Partner Portal Overview Dashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPartnerRole = "VENUE_OWNER";
  });

  it("renders partner metrics: redemptions, footfall, and estimated commission in INR", async () => {
    renderPartnerHome();

    await waitFor(() => {
      expect(screen.getByText(/Today's Redemptions/i)).toBeInTheDocument();
      expect(screen.getByText(/Month Footfall/i)).toBeInTheDocument();
      expect(screen.getByText(/Commission Accrued/i)).toBeInTheDocument();
    });

    // Check prominent validate voucher button
    expect(screen.getByRole("button", { name: /Validate Diner Voucher/i })).toBeInTheDocument();
  });

  it("renders onboarding completion checklist with progress percentage", async () => {
    renderPartnerHome();

    await waitFor(() => {
      expect(screen.getByText("80% Complete")).toBeInTheDocument();
      expect(screen.getByText("Venue Profile & Name")).toBeInTheDocument();
      expect(screen.getByText("Queer-Friendly Badge Verification")).toBeInTheDocument();
    });
  });

  it("displays ErrorState when partner overview endpoint fails", async () => {
    server.use(
      http.get("*/v1/partner/overview", () => {
        return HttpResponse.json(
          {
            error: {
              code: "PARTNER_OVERVIEW_ERROR",
              message: "Failed to aggregate partner statements",
              request_id: "req_p_err_01",
            },
          },
          { status: 500 },
        );
      }),
    );

    renderPartnerHome();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByText(/Failed to aggregate partner statements/i)).toBeInTheDocument();
    });
  });

  it("supports VENUE_STAFF role accessing dashboard and validate button", async () => {
    mockPartnerRole = "VENUE_STAFF";
    renderPartnerHome();

    await waitFor(() => {
      expect(screen.getByText(/Validate Diner Voucher/i)).toBeInTheDocument();
    });
  });
});
