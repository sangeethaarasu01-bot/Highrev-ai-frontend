import type { ReactNode } from "react";
import { screen } from "@testing-library/dom";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CreateTestSuiteForm } from "@/components/testing/create-test-suite-form";
import * as testSuitesApi from "@/lib/api/test-suites";

const routerPush = vi.fn();
const showToast = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ showToast }),
}));

vi.mock("@/lib/api/test-suites", () => ({
  createTestSuite: vi.fn(),
}));

function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("CreateTestSuiteForm", () => {
  beforeEach(() => {
    cleanup();
    routerPush.mockReset();
    showToast.mockReset();
    vi.mocked(testSuitesApi.createTestSuite).mockReset();
  });

  it("shows Close and Next in the header and keeps Next disabled until required fields are filled", async () => {
    const user = userEvent.setup();
    renderWithClient(<CreateTestSuiteForm workspaceId="ws-1" />);

    expect(screen.getByRole("heading", { name: /create test suite/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^close$/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /next: generate test scenarios/i }),
    ).toBeDisabled();
    expect(screen.getByLabelText(/test suite title/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/prompt for creating test scenarios/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/upload relevant documents/i)).toBeInTheDocument();
    expect(screen.getByText(/optional/i)).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/test suite title/i),
      "Payroll module end-to-end regression",
    );
    expect(
      screen.getByRole("button", { name: /next: generate test scenarios/i }),
    ).toBeDisabled();

    await user.type(
      screen.getByLabelText(/prompt for creating test scenarios/i),
      "Cover salary calculations and payslip generation.",
    );
    expect(
      screen.getByRole("button", { name: /next: generate test scenarios/i }),
    ).toBeEnabled();
  });

  it("returns to the testing list when Close is clicked", async () => {
    const user = userEvent.setup();
    renderWithClient(<CreateTestSuiteForm workspaceId="ws-1" />);
    await user.click(screen.getByRole("button", { name: /^close$/i }));
    expect(routerPush).toHaveBeenCalledWith("/testing");
  });
});
