import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Analytics from "../Analytics";
import { renderWithProviders } from "@/test/test-utils";

// Mock useTurrets hook
vi.mock("@/hooks/useTurrets", () => ({
  useTurrets: vi.fn(() => ({
    turrets: [
      { id: "1", turretId: "T001", name: "Turret 1", turretName: "Turret 1", ip: "192.168.1.1", port: 8080, notificationIP: "", subscribePort: 9090, profileName: "Default", noOfChannel: 10, channels: [], isActive: true, isDeleted: false },
      { id: "2", turretId: "T002", name: "Turret 2", turretName: "Turret 2", ip: "192.168.1.2", port: 8081, notificationIP: "", subscribePort: 9091, profileName: "Default", noOfChannel: 5, channels: [], isActive: false, isDeleted: false },
    ],
    isLoading: false,
    addTurret: vi.fn(),
    updateTurret: vi.fn(),
    deleteTurret: vi.fn(),
    refetch: vi.fn(),
  })),
  // Re-export the Turret type
}));

// Mock chart components that may use recharts
vi.mock("@/components/PageStatsHeader", () => ({
  PageStatsHeader: ({ title, controls }: { title: string; controls?: React.ReactNode }) => (
    <div data-testid="stats-header">
      {title}
      {controls}
    </div>
  ),
}));

vi.mock("@/components/analytics/TurretTable", () => ({
  default: ({ turrets }: { turrets: any[] }) => (
    <div data-testid="turret-table">
      {turrets.map((t: any) => (
        <div key={t.id}>{t.turretName}</div>
      ))}
    </div>
  ),
}));

vi.mock("@/components/analytics/CreateTurretModal", () => ({
  default: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div data-testid="create-modal">Create Modal</div> : null,
}));

vi.mock("@/components/analytics/UpdateTurretModal", () => ({
  default: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div data-testid="update-modal">Update Modal</div> : null,
}));

vi.mock("@/components/analytics/UploadCSVModal", () => ({
  default: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div data-testid="upload-modal">Upload Modal</div> : null,
}));

describe("Analytics Page", () => {
  it("renders the turret management header", () => {
    renderWithProviders(<Analytics />);

    expect(screen.getByText("Turret Management")).toBeInTheDocument();
  });

  it("renders turret table with data", () => {
    renderWithProviders(<Analytics />);

    expect(screen.getByTestId("turret-table")).toBeInTheDocument();
    expect(screen.getByText("Turret 1")).toBeInTheDocument();
    expect(screen.getByText("Turret 2")).toBeInTheDocument();
  });

  it("opens create modal on Create button click", async () => {
    renderWithProviders(<Analytics />);

    await userEvent.click(screen.getByText("Create"));

    expect(screen.getByTestId("create-modal")).toBeInTheDocument();
  });

  it("opens upload modal on CSV button click", async () => {
    renderWithProviders(<Analytics />);

    await userEvent.click(screen.getByText("CSV"));

    expect(screen.getByTestId("upload-modal")).toBeInTheDocument();
  });

  it("renders stats header", () => {
    renderWithProviders(<Analytics />);

    expect(screen.getByTestId("stats-header")).toBeInTheDocument();
  });
});
