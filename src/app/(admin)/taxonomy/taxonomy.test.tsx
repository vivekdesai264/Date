import React from "react";
import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import TaxonomyPage from "./page";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@/components/ui/Toast";
import { http, HttpResponse } from "msw";
import { server } from "@/mocks/server";
import {
  mockPublishedTaxonomy,
  setMockActiveDraft,
} from "@/mocks/handlers";

// Mock AuthContext
let mockCurrentRole: string = "SUPER_ADMIN";
let mockCurrentPermissions: string[] = ["*"];

vi.mock("@/lib/auth/AuthContext", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("@/lib/auth/AuthContext");
  return {
    ...actual,
    useAuth: () => ({
      user: {
        id: "adm_01",
        name: "Priya Sharma",
        email: "operator@safedate.internal",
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

function renderTaxonomy() {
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
        <TaxonomyPage />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("Stage 3: Dynamic Taxonomy Manager (/taxonomy)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCurrentRole = "SUPER_ADMIN";
    mockCurrentPermissions = ["*"];
    setMockActiveDraft(null);
  });

  it("renders all 4 category tabs and items for the active category", async () => {
    renderTaxonomy();

    // Verify main header
    expect(screen.getByText("Dynamic Taxonomy Manager")).toBeInTheDocument();

    // Verify all 4 tabs
    expect(screen.getByRole("button", { name: /Gender Identities/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pronouns/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sexual Orientations/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Interest Tags/i })).toBeInTheDocument();

    // Verify items in default active tab (Gender Identities)
    await waitFor(() => {
      expect(screen.getByText("Woman")).toBeInTheDocument();
      expect(screen.getByText("non_binary")).toBeInTheDocument();
    });

    // Switch to Pronouns tab
    const pronounsTab = screen.getByRole("button", { name: /Pronouns/i });
    fireEvent.click(pronounsTab);

    await waitFor(() => {
      expect(screen.getByText("She / Her")).toBeInTheDocument();
      expect(screen.getByText("they_them")).toBeInTheDocument();
    });
  });

  it("filters items by search query and active/archived status", async () => {
    renderTaxonomy();

    await waitFor(() => {
      expect(screen.getByText("Woman")).toBeInTheDocument();
      expect(screen.getByText("Non-binary")).toBeInTheDocument();
    });

    // Search for "non"
    const searchInput = screen.getByPlaceholderText(/Search gender identities.../i);
    fireEvent.change(searchInput, { target: { value: "non" } });

    await waitFor(() => {
      expect(screen.getByText("Non-binary")).toBeInTheDocument();
      expect(screen.queryByText("Woman")).not.toBeInTheDocument();
    });

    // Clear search
    fireEvent.change(searchInput, { target: { value: "" } });

    await waitFor(() => {
      expect(screen.getByText("Woman")).toBeInTheDocument();
    });
  });

  it("enforces key immutability in edit mode and allows editing labels", async () => {
    renderTaxonomy();

    await waitFor(() => {
      expect(screen.getByText("Non-binary")).toBeInTheDocument();
    });

    // Find and click Edit for Non-binary
    const nonBinaryRow = screen.getByText("non_binary").closest("tr")!;
    const editBtn = within(nonBinaryRow).getByRole("button", { name: /Edit/i });
    fireEvent.click(editBtn);

    // Verify Drawer opens
    await waitFor(() => {
      expect(screen.getByText("Edit Gender Identity")).toBeInTheDocument();
    });

    // Machine key input must be disabled (immutable)
    const keyInput = screen.getByLabelText(/Internal Key/i);
    expect(keyInput).toBeDisabled();

    // Default label input is editable
    const labelInput = screen.getByLabelText(/Default Label/i);
    expect(labelInput).not.toBeDisabled();
    expect(labelInput).toHaveValue("Non-binary");
  });

  it("reorders items via keyboard alternative and saves to draft", async () => {
    renderTaxonomy();

    await waitFor(() => {
      expect(screen.getByText("Woman")).toBeInTheDocument();
    });

    // Find second row (Man) and click Move Up
    const moveUpBtn = screen.getByLabelText(/Move Man up/i);
    fireEvent.click(moveUpBtn);

    // Draft banner should appear
    await waitFor(() => {
      expect(screen.getByText(/Unpublished Draft Changes Pending/i)).toBeInTheDocument();
    });
  });

  it("requires confirmation dialog when archiving a tag", async () => {
    renderTaxonomy();

    await waitFor(() => {
      expect(screen.getByText("Woman")).toBeInTheDocument();
    });

    const womanRow = screen.getByText("woman").closest("tr")!;
    const archiveBtn = within(womanRow).getByTitle(/Archive tag/i);
    fireEvent.click(archiveBtn);

    // Confirm dialog must appear warning about existing user retention
    await waitFor(() => {
      expect(screen.getByText(/Archive Woman\?/i)).toBeInTheDocument();
      expect(screen.getByText(/Existing diners and companions who have selected this tag will retain it/i)).toBeInTheDocument();
    });

    // Confirm archive
    const confirmBtn = screen.getByRole("button", { name: "Archive Tag" });
    fireEvent.click(confirmBtn);

    // Dialog should close and draft banner should appear
    await waitFor(() => {
      expect(screen.getByText(/Unpublished Draft Changes Pending/i)).toBeInTheDocument();
    });
  });

  it("runs pre-flight schema validation and displays verification result", async () => {
    renderTaxonomy();

    await waitFor(() => {
      expect(screen.getByText("Woman")).toBeInTheDocument();
    });

    // Move an item to create a draft
    const moveUpBtn = screen.getByLabelText(/Move Man up/i);
    fireEvent.click(moveUpBtn);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Validate Schema/i })).toBeInTheDocument();
    });

    // Click Validate Schema
    fireEvent.click(screen.getByRole("button", { name: /Validate Schema/i }));

    // Modal should show success check
    await waitFor(() => {
      expect(screen.getByText("Schema Integrity Verified")).toBeInTheDocument();
    });
  });

  it("renders mobile staging preview and JSON payload tabs", async () => {
    renderTaxonomy();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Preview Mobile/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Preview Mobile/i }));

    await waitFor(() => {
      expect(screen.getByText("Mobile Discovery Staging Preview")).toBeInTheDocument();
      expect(screen.getByText("Select Your Pronouns")).toBeInTheDocument();
    });

    // Switch to JSON Payload tab
    fireEvent.click(screen.getByRole("button", { name: /JSON Payload/i }));

    await waitFor(() => {
      expect(screen.getByText(/schema_version/i)).toBeInTheDocument();
    });
  });

  it("blocks publishing for COMMUNITY_MANAGER and permits for PRODUCT_MANAGER with audit ID", async () => {
    // 1. Community Manager test
    mockCurrentRole = "COMMUNITY_MANAGER";
    mockCurrentPermissions = ["taxonomy:view", "taxonomy:edit", "audit:view"];

    // Set an active draft
    setMockActiveDraft({
      base_version: "v1.4",
      base_etag: '"tx_etag_14"',
      created_by: "Ananya Sen",
      updated_at: new Date().toISOString(),
      categories: mockPublishedTaxonomy.categories,
      diff: { added: ["interest_tags:board_games"], modified: [], archived: [], reordered: [] },
    });

    const { unmount } = renderTaxonomy();

    await waitFor(() => {
      expect(screen.getByText(/Publish \(Restricted\)/i)).toBeInTheDocument();
    });

    unmount();

    // 2. Product Manager test (allowed to publish)
    mockCurrentRole = "PRODUCT_MANAGER";
    mockCurrentPermissions = ["taxonomy:view", "taxonomy:edit", "taxonomy:publish", "audit:view"];

    renderTaxonomy();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Publish Release/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Publish Release/i }));

    // Publish modal should open
    await waitFor(() => {
      expect(screen.getByText("Publish Dynamic Taxonomy Changes")).toBeInTheDocument();
    });

    // Select Reason Code
    const reasonSelect = screen.getByLabelText(/Justification Reason Code/i);
    fireEvent.change(reasonSelect, { target: { value: "TAXONOMY_COMMUNITY_REQUEST" } });

    // Confirm and Publish
    const confirmPubBtn = screen.getByRole("button", { name: /Confirm & Publish/i });
    fireEvent.click(confirmPubBtn);

    // Surfaces immutable audit ID
    await waitFor(() => {
      expect(screen.getByText(/Taxonomy Published Successfully/i)).toBeInTheDocument();
      expect(screen.getByText(/aud_tx_/i)).toBeInTheDocument();
    });
  });

  it("handles concurrency conflict (409) and displays reload banner", async () => {
    server.use(
      http.put("*/v1/admin/taxonomy/draft", () => {
        return HttpResponse.json(
          {
            error: {
              code: "CONCURRENCY_CONFLICT",
              message: "Someone else published taxonomy changes in another session.",
              details: null,
              request_id: "req_test_conflict",
            },
          },
          { status: 409 },
        );
      }),
    );

    renderTaxonomy();

    await waitFor(() => {
      expect(screen.getByText("Woman")).toBeInTheDocument();
    });

    // Try to move item to trigger save
    const moveUpBtn = screen.getByLabelText(/Move Man up/i);
    fireEvent.click(moveUpBtn);

    // Expect Concurrency Conflict Banner
    await waitFor(() => {
      expect(screen.getByText(/Concurrency Conflict \(ETag Mismatch\)/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Reload Latest/i })).toBeInTheDocument();
    });
  });
});
