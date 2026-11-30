import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import ModerationPage from "./page";
import AppealAdjudicationPage from "./appeals/[id]/page";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@/components/ui/Toast";
import { http, HttpResponse } from "msw";
import { server } from "@/mocks/server";
import { resetMockModeration } from "@/mocks/handlers";

// Mock AuthContext
let mockCurrentRole: string = "SENIOR_MODERATOR";
let mockCurrentPermissions: string[] = [
  "moderation:view",
  "moderation:appeal:decide",
  "audit:view",
];

vi.mock("@/lib/auth/AuthContext", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("@/lib/auth/AuthContext");
  return {
    ...actual,
    useAuth: () => ({
      user: {
        id: "adm_02",
        name: "Vikram Mehta",
        email: "moderator@safedate.internal",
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

// Mock Next.js useParams
let mockParamsId = "app_5501";
vi.mock("next/navigation", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("next/navigation");
  return {
    ...actual,
    useParams: () => ({ id: mockParamsId }),
    useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
  };
});

function renderModerationFeed() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <ModerationPage />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

function renderAppealAdjudication() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AppealAdjudicationPage />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("Stage 4: Moderation Incident Feed & Appeal Portal (/moderation)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCurrentRole = "SENIOR_MODERATOR";
    mockCurrentPermissions = ["moderation:view", "moderation:appeal:decide", "audit:view"];
    mockParamsId = "app_5501";
    resetMockModeration();
  });

  it("renders incident feed with trigger source badges and confidence telemetry", async () => {
    renderModerationFeed();

    expect(screen.getByText("Trust & Safety Moderation Feed")).toBeInTheDocument();
    expect(screen.getByText(/NON-NEGOTIABLE PRIVACY BOUNDARY/i)).toBeInTheDocument();

    await waitFor(() => {
      // NLP text trigger
      expect(screen.getByText("inc_nlp_9841")).toBeInTheDocument();
      expect(screen.getAllByText("distilbert-indic-safety-v2.1").length).toBeGreaterThan(0);

      // NSFW vision trigger
      expect(screen.getByText("inc_nsfw_1029")).toBeInTheDocument();
      expect(screen.getAllByText("tflite-quant-v4.0.2").length).toBeGreaterThan(0);
    });

    // Verify source badges
    expect(screen.getAllByText("NLP_TEXT").length).toBeGreaterThan(0);
    expect(screen.getAllByText("NSFW_VISION").length).toBeGreaterThan(0);
  });

  it("STRICT PRIVACY: never renders raw image tags or biometric facial captures", async () => {
    const { container } = renderModerationFeed();

    await waitFor(() => {
      expect(screen.getByText("inc_nlp_9841")).toBeInTheDocument();
    });

    // Zero image tags allowed in moderation feed
    const images = container.querySelectorAll("img");
    expect(images.length).toBe(0);
  });

  it("filters incident feed by trigger source (NLP vs NSFW)", async () => {
    renderModerationFeed();

    await waitFor(() => {
      expect(screen.getByText("inc_nlp_9841")).toBeInTheDocument();
      expect(screen.getByText("inc_nsfw_1029")).toBeInTheDocument();
    });

    // Filter to NSFW Vision only
    const nsfwBtn = screen.getByRole("button", { name: "NSFW Vision" });
    fireEvent.click(nsfwBtn);

    await waitFor(() => {
      expect(screen.getByText("inc_nsfw_1029")).toBeInTheDocument();
      expect(screen.queryByText("inc_nlp_9841")).not.toBeInTheDocument();
    });
  });

  it("blocks moderation access for unauthorized roles (e.g. FINANCE_OPS)", async () => {
    mockCurrentRole = "FINANCE_OPS";
    mockCurrentPermissions = ["finance:view", "audit:view"];

    renderModerationFeed();

    expect(screen.getByText("Access Restricted")).toBeInTheDocument();
    expect(screen.getByText(/Requires TRUST_SAFETY_OPERATOR, SENIOR_MODERATOR, or SUPER_ADMIN role/i)).toBeInTheDocument();
  });

  it("renders appeal dossier with user statement and history timeline", async () => {
    mockParamsId = "app_5501";
    renderAppealAdjudication();

    await waitFor(() => {
      expect(screen.getByText(/Appeal Adjudication: app_5501/i)).toBeInTheDocument();
      expect(screen.getByText(/Automated Classifier Trigger Metadata/i)).toBeInTheDocument();
      expect(screen.getByText(/User Appeal Submission Statement/i)).toBeInTheDocument();
      expect(screen.getByText(/Audit History Timeline/i)).toBeInTheDocument();
      expect(screen.getByText(/My message was misunderstood slang between close friends/i)).toBeInTheDocument();
    });
  });

  it("enforces confirmation keyword UPHOLD and mandatory reason code when upholding ban", async () => {
    mockParamsId = "app_5501";
    renderAppealAdjudication();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Uphold Ban/i })).toBeInTheDocument();
    });

    // Click Uphold Ban
    fireEvent.click(screen.getByRole("button", { name: /Uphold Ban/i }));

    // Verify Irreversible Warning
    await waitFor(() => {
      expect(screen.getByText(/IRREVERSIBLE ACTION: Permanent Biometric Blacklisting/i)).toBeInTheDocument();
    });

    // Attempt to submit without reason code or keyword
    const submitBtn = screen.getByRole("button", { name: "Confirm Adjudication" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/A standardized justification reason code is mandatory/i)).toBeInTheDocument();
    });

    // Wait for reason codes to load
    await waitFor(() => {
      expect(screen.getByLabelText(/Justification Reason Code/i)).toBeInTheDocument();
    });

    // Select reason code
    const reasonSelect = screen.getByLabelText(/Justification Reason Code/i);
    fireEvent.change(reasonSelect, { target: { value: "APPEAL_CONFIRMED_VIOLATION" } });

    // Enter note
    const noteInput = await screen.findByPlaceholderText(/Provide specific operational justification/i);
    fireEvent.change(noteInput, { target: { value: "Confirmed deliberate policy violation following operator audit review." } });

    // Try submit without typing keyword
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/You must type "UPHOLD" exactly/i)).toBeInTheDocument();
    });

    // Type UPHOLD keyword
    const keywordInput = screen.getByPlaceholderText('Type "UPHOLD"');
    fireEvent.change(keywordInput, { target: { value: "UPHOLD" } });

    // Submit adjudication
    fireEvent.click(submitBtn);

    // Modal closes and status updates with audit ID
    await waitFor(() => {
      expect(screen.getByText(/Official Senior Moderator Adjudication Record/i)).toBeInTheDocument();
      expect(screen.getAllByText(/aud_mod_/i).length).toBeGreaterThan(0);
    });
  });

  it("reinstates account on false positive detection with reason code", async () => {
    mockParamsId = "app_5501";
    renderAppealAdjudication();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Reinstate Account/i })).toBeInTheDocument();
    });

    // Click Reinstate Account
    fireEvent.click(screen.getByRole("button", { name: /Reinstate Account/i }));

    await waitFor(() => {
      expect(screen.getByText(/Reinstate Account \(False Positive\)/i)).toBeInTheDocument();
    });

    // Wait for reason codes to load
    await waitFor(() => {
      expect(screen.getByLabelText(/Justification Reason Code/i)).toBeInTheDocument();
    });

    // Select False Positive Reason Code
    const reasonSelect = screen.getByLabelText(/Justification Reason Code/i);
    fireEvent.change(reasonSelect, { target: { value: "APPEAL_FALSE_POSITIVE" } });

    // Enter Note
    const noteInput = await screen.findByPlaceholderText(/Provide specific operational justification/i);
    fireEvent.change(noteInput, {
      target: { value: "Classified benign conversational dialect as false positive; user restored." },
    });

    // Submit
    const submitBtn = screen.getByRole("button", { name: "Confirm Adjudication" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Official Senior Moderator Adjudication Record/i)).toBeInTheDocument();
      expect(screen.getByText("REINSTATED")).toBeInTheDocument();
    });
  });

  it("handles double-decision conflict (409) gracefully", async () => {
    mockParamsId = "app_5501";

    server.use(
      http.post("*/v1/moderation/appeals/:id/decision", () => {
        return HttpResponse.json(
          {
            error: {
              code: "ALREADY_DECIDED",
              message: "This appeal has already been decided by Priya Sharma.",
              details: {
                decided_by: "Priya Sharma",
                decided_at: "2026-11-19T15:05:00Z",
                action: "UPHELD",
              },
              request_id: "req_conflict_app",
            },
          },
          { status: 409 },
        );
      }),
    );

    renderAppealAdjudication();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Reinstate Account/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Reinstate Account/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Justification Reason Code/i)).toBeInTheDocument();
    });

    const reasonSelect = screen.getByLabelText(/Justification Reason Code/i);
    fireEvent.change(reasonSelect, { target: { value: "APPEAL_FALSE_POSITIVE" } });

    const noteInput = await screen.findByPlaceholderText(/Provide specific operational justification/i);
    fireEvent.change(noteInput, { target: { value: "False positive detection confirmed by operator." } });

    const submitBtn = screen.getByRole("button", { name: "Confirm Adjudication" });
    fireEvent.click(submitBtn);

    // 409 Conflict Banner displayed
    await waitFor(() => {
      expect(screen.getByText("Concurrent Adjudication Notice")).toBeInTheDocument();
      expect(screen.getByText(/This appeal has already been decided by Priya Sharma/i)).toBeInTheDocument();
    });
  });
});
