import React from "react";
import { render, screen, waitFor, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import AdminOverviewPage from "./page";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@/components/ui/Toast";
import { realtime } from "@/lib/realtime";
import { http, HttpResponse } from "msw";
import { server } from "@/mocks/server";

// Mock AuthContext with configurable role
let mockCurrentRole: string = "SUPER_ADMIN";
const mockCurrentUser = {
  id: "adm_01",
  name: "Priya Sharma",
  email: "operator@safedate.internal",
  role: "SUPER_ADMIN",
  permissions: ["*"],
};

vi.mock("@/lib/auth/AuthContext", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("@/lib/auth/AuthContext");
  return {
    ...actual,
    useAuth: () => ({
      user: mockCurrentUser,
      role: mockCurrentRole,
      permissions:
        mockCurrentRole === "SUPER_ADMIN"
          ? ["*"]
          : mockCurrentRole === "FINANCE_OPS"
          ? ["finance:view", "finance:refund", "audit:view"]
          : mockCurrentRole === "TRUST_SAFETY_OPERATOR"
          ? ["kyc:view", "moderation:view", "sos:view", "sos:ack", "audit:view"]
          : mockCurrentRole === "PRODUCT_MANAGER"
          ? ["taxonomy:view", "taxonomy:edit", "taxonomy:publish", "audit:view"]
          : [],
      logout: vi.fn(),
      setSession: vi.fn(),
    }),
  };
});

function renderOverview() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AdminOverviewPage />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("Stage 2: Admin Overview Dashboard & Role-Aware Widgets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCurrentRole = "SUPER_ADMIN";
    realtime.setSosCount(1);
  });

  it("renders all widgets for SUPER_ADMIN role (SOS, Bookings, KYC, Moderation, Finance)", async () => {
    mockCurrentRole = "SUPER_ADMIN";
    renderOverview();

    // Verify always-visible widgets
    expect(screen.getByText("Active SOS Alerts")).toBeInTheDocument();
    expect(screen.getByText("Active Bookings")).toBeInTheDocument();

    // Super Admin should see KYC, Moderation, and Finance
    await waitFor(() => {
      expect(screen.getByText("KYC Review Queue")).toBeInTheDocument();
      expect(screen.getByText("Moderation (24h)")).toBeInTheDocument();
      expect(screen.getByText("Settlements Today")).toBeInTheDocument();
    });
  });

  it("shows KYC and Moderation but HIDES Finance for TRUST_SAFETY_OPERATOR", async () => {
    mockCurrentRole = "TRUST_SAFETY_OPERATOR";
    renderOverview();

    await waitFor(() => {
      expect(screen.getByText("KYC Review Queue")).toBeInTheDocument();
      expect(screen.getByText("Moderation (24h)")).toBeInTheDocument();
    });

    // Finance must be strictly hidden from Trust & Safety operator
    expect(screen.queryByText("Settlements Today")).not.toBeInTheDocument();
  });

  it("shows Finance Settlements but HIDES KYC and Moderation for FINANCE_OPS", async () => {
    mockCurrentRole = "FINANCE_OPS";
    renderOverview();

    await waitFor(() => {
      expect(screen.getByText("Settlements Today")).toBeInTheDocument();
    });

    // KYC and Moderation must be hidden from Finance Ops
    expect(screen.queryByText("KYC Review Queue")).not.toBeInTheDocument();
    expect(screen.queryByText("Moderation (24h)")).not.toBeInTheDocument();
  });

  it("shows Taxonomy Manager quick card but HIDES Finance and KYC for PRODUCT_MANAGER", async () => {
    mockCurrentRole = "PRODUCT_MANAGER";
    renderOverview();

    await waitFor(() => {
      expect(screen.getByText("Taxonomy Manager")).toBeInTheDocument();
    });

    // Finance and KYC hidden
    expect(screen.queryByText("Settlements Today")).not.toBeInTheDocument();
    expect(screen.queryByText("KYC Review Queue")).not.toBeInTheDocument();
  });

  it("updates SOS badge and alert pill in real-time when event arrives", async () => {
    mockCurrentRole = "SUPER_ADMIN";
    renderOverview();

    // Initial count is 1 and query resolves
    await waitFor(() => {
      expect(screen.getByText("URGENT DISPATCH")).toBeInTheDocument();
      expect(screen.getByText("18")).toBeInTheDocument();
    });

    // Click "+ Test SOS Ping" which increments real-time count to 2
    const testPingBtn = screen.getByRole("button", { name: /\+ Test SOS Ping/i });
    fireEvent.click(testPingBtn);

    await waitFor(() => {
      expect(screen.getByText("2")).toBeInTheDocument();
    });

    // Acknowledge all SOS -> count becomes 0
    act(() => {
      realtime.setSosCount(0);
    });

    await waitFor(() => {
      expect(screen.queryByText("URGENT DISPATCH")).not.toBeInTheDocument();
    });
  });

  it("displays ErrorState with retry button when overview API fails", async () => {
    server.use(
      http.get("*/v1/admin/overview", () => {
        return HttpResponse.json(
          {
            error: {
              code: "OVERVIEW_SERVICE_DOWN",
              message: "Telemetry database connection timeout",
              request_id: "req_fail_overview_01",
            },
          },
          { status: 500 },
        );
      }),
    );

    renderOverview();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByText(/Telemetry database connection timeout/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Try Again/i })).toBeInTheDocument();
    });
  });
});
