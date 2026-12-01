import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import FinancePage from "./page";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@/components/ui/Toast";
import { formatPaiseToINR } from "@/lib/utils";
import { server } from "@/mocks/server";
import { resetMockFinance } from "@/mocks/handlers";

// Mock AuthContext
let mockCurrentRole: string = "FINANCE_OPS";
let mockCurrentPermissions: string[] = [
  "finance:view",
  "finance:refund",
  "audit:view",
];

vi.mock("@/lib/auth/AuthContext", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("@/lib/auth/AuthContext");
  return {
    ...actual,
    useAuth: () => ({
      user: {
        id: "adm_fin_01",
        name: "Siddharth Verma",
        email: "finance@safedate.internal",
        role: mockCurrentRole,
        permissions: mockCurrentPermissions,
      },
      role: mockCurrentRole,
      permissions: mockCurrentPermissions,
      logout: vi.fn(),
      setSession: vi.fn(),
    }),
  };
});

// Mock Next.js navigation
vi.mock("next/navigation", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("next/navigation");
  return {
    ...actual,
    useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
  };
});

// Mock clipboard
Object.assign(navigator, {
  clipboard: {
    writeText: vi.fn().mockImplementation(() => Promise.resolve()),
  },
});

function renderFinancePage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <FinancePage />
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe("Module 6: Financial Reconciliation Dashboard", () => {
  beforeEach(() => {
    resetMockFinance();
    mockCurrentRole = "FINANCE_OPS";
    mockCurrentPermissions = ["finance:view", "finance:refund", "audit:view"];
    vi.clearAllMocks();
  });

  it("1. Renders summary KPI strip with exact INR values formatted from integer paise", async () => {
    renderFinancePage();

    // Verify title and description
    expect(screen.getByText(/Financial Reconciliation & Ledger/i)).toBeInTheDocument();

    // Check KPI strip values from mock:
    // total_settled_paise: 8450000 -> ₹84,500.00
    // total_escrow_paise: 6200000 -> ₹62,000.00
    // total_refunds_paise: 159000 -> ₹1,590.00
    // failed_mandates_grace_count: 3
    await waitFor(() => {
      expect(screen.getByText("₹84,500.00")).toBeInTheDocument();
      expect(screen.getByText("₹62,000.00")).toBeInTheDocument();
      expect(screen.getByText("₹1,590.00")).toBeInTheDocument();
      expect(screen.getByText("3")).toBeInTheDocument();
    });
  });

  it("2. Renders double-entry ledger transactions and displays debit/credit legs", async () => {
    renderFinancePage();

    await waitFor(() => {
      expect(screen.getByText("txn_rzp_9841")).toBeInTheDocument();
    });

    // Check transaction type badges
    expect(screen.getByText("ESCROW")).toBeInTheDocument();

    // Check integer paise amounts converted to INR
    // txn_rzp_9841: 150000 paise -> ₹1,500.00
    expect(screen.getByText("₹1,500.00")).toBeInTheDocument();

    // Check double-entry legs
    expect(screen.getByText(/Dr: ACC_DINER_WALLET_IN/i)).toBeInTheDocument();
    expect(screen.getByText(/Cr: ACC_ESCROW_HOLDING/i)).toBeInTheDocument();

    // Check gateway status
    expect(screen.getAllByText(/RZP: SETTLED_TO_BANK/i).length).toBeGreaterThan(0);
  });

  it("3. Filters transactions by type and search query", async () => {
    renderFinancePage();

    await waitFor(() => {
      expect(screen.getByText("txn_rzp_9841")).toBeInTheDocument();
      expect(screen.getByText("txn_rzp_9844")).toBeInTheDocument();
    });

    // Filter by type: ESCROW
    const typeSelect = screen.getByLabelText(/Filter by Transaction Type/i);
    fireEvent.change(typeSelect, { target: { value: "ESCROW" } });

    await waitFor(() => {
      expect(screen.getByText("txn_rzp_9841")).toBeInTheDocument();
      expect(screen.queryByText("txn_rzp_9844")).not.toBeInTheDocument();
    });

    // Search by Razorpay payment ID
    const searchInput = screen.getByPlaceholderText(/Search by Transaction ID or Razorpay ID/i);
    fireEvent.change(searchInput, { target: { value: "pay_O7Q14v89xY" } });

    await waitFor(() => {
      expect(screen.getByText("txn_rzp_9841")).toBeInTheDocument();
    });
  });

  it("4. Opens transaction detail drawer and verifies 80/20 companion escrow split visualization", async () => {
    renderFinancePage();

    await waitFor(() => {
      expect(screen.getByText("txn_rzp_9841")).toBeInTheDocument();
    });

    // Click "View Legs" on the escrow transaction
    const viewLegsButtons = screen.getAllByRole("button", { name: /View Legs/i });
    fireEvent.click(viewLegsButtons[0]);

    // Detail drawer appears
    await waitFor(() => {
      expect(screen.getAllByText(/Double-Entry Ledger Legs/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/80\/20 Companion Escrow Split/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/Companion Payout/i)).toBeInTheDocument();
      expect(screen.getByText((content) => content.includes("1,200.00"))).toBeInTheDocument();
      expect(screen.getByText((content) => content.includes("300.00"))).toBeInTheDocument();
      expect(screen.getByText(/120000 paise/i)).toBeInTheDocument();
    });
  });

  it("5. Role protection: Blocks access for unauthorized roles with 403 Forbidden", async () => {
    mockCurrentRole = "TRUST_SAFETY_OPERATOR";
    mockCurrentPermissions = ["moderation:view"];

    renderFinancePage();

    await waitFor(() => {
      expect(screen.getByText(/Access Restricted \(403 Forbidden\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Request ID: req_fin_denied_403/i)).toBeInTheDocument();
    });

    expect(screen.queryByText(/Financial Reconciliation & Ledger/i)).not.toBeInTheDocument();
  });

  it("6. Initiates refund modal: validates max refundable amount, captures mandatory reason code and note, and returns audit ID", async () => {
    renderFinancePage();

    await waitFor(() => {
      expect(screen.getByText("txn_rzp_9841")).toBeInTheDocument();
    });

    // Click "Refund" button
    const refundButtons = screen.getAllByRole("button", { name: /^Refund$/i });
    fireEvent.click(refundButtons[0]);

    // Refund modal opens
    await waitFor(() => {
      expect(screen.getByText(/Initiate Refund: txn_rzp_9841/i)).toBeInTheDocument();
      expect(screen.getByText(/Max refundable: ₹1,500.00/i)).toBeInTheDocument();
    });

    // Check validation if required fields are missing
    const submitBtn = screen.getByRole("button", { name: /Confirm Refund/i });

    // Set an invalid amount exceeding max refundable
    const amountInput = screen.getByRole("spinbutton");
    fireEvent.change(amountInput, { target: { value: "2000.00" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Refund amount cannot exceed the maximum refundable balance/i)).toBeInTheDocument();
    });

    // Fix amount back to valid
    fireEvent.change(amountInput, { target: { value: "1500.00" } });

    // Wait for reason codes to load and select
    await waitFor(() => {
      expect(screen.getByText(/Companion Trip Cancelled/i)).toBeInTheDocument();
    });

    const reasonSelect = screen.getByLabelText(/Justification Reason Code/i);
    fireEvent.change(reasonSelect, { target: { value: "REFUND_CANCELLED_BY_HOST" } });

    // Submit refund
    fireEvent.click(screen.getByRole("button", { name: /Confirm Refund/i }));

    // Verify success state and returned audit ID
    await waitFor(() => {
      expect(screen.getByText(/Refund Processed Successfully/i)).toBeInTheDocument();
      expect(screen.getAllByText(/aud_fin_/i).length).toBeGreaterThan(0);
    });
  });

  it("7. Handles async CSV export job flow and displays download link upon completion", async () => {
    renderFinancePage();

    await waitFor(() => {
      expect(screen.getByText(/Financial Reconciliation & Ledger/i)).toBeInTheDocument();
    });

    // Click "Export Accounting CSV"
    const exportBtn = screen.getByRole("button", { name: /Export Accounting CSV/i });
    fireEvent.click(exportBtn);

    // Export modal opens
    await waitFor(() => {
      expect(screen.getByText(/Export Reconciliation Ledger \(CSV\)/i)).toBeInTheDocument();
    });

    // Click "Generate Export"
    const generateBtn = screen.getByRole("button", { name: /Generate Export/i });
    fireEvent.click(generateBtn);

    // Job completes and surfaces download button
    await waitFor(() => {
      expect(screen.getByText(/Reconciliation CSV Ready/i)).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Download Reconciliation CSV/i })).toBeInTheDocument();
    });
  });

  it("8. Switches to Refunds History tab and displays processed refunds with audit ID", async () => {
    renderFinancePage();

    await waitFor(() => {
      expect(screen.getByText(/Refunds History/i)).toBeInTheDocument();
    });

    // Click Refunds History tab
    const refundsTab = screen.getByRole("button", { name: /Refunds History/i });
    fireEvent.click(refundsTab);

    // Verify refunds table renders items
    await waitFor(() => {
      expect(screen.getByText("rfnd_01")).toBeInTheDocument();
      expect(screen.getByText("txn_rzp_9845")).toBeInTheDocument();
      expect(screen.getByText("aud_fin_9912")).toBeInTheDocument();
      expect(screen.getByText("Priya Sharma")).toBeInTheDocument();
    });
  });
});
