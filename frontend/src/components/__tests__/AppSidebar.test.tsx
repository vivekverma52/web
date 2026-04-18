import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { Activity, BarChart3, Users } from "lucide-react";
import AppSidebar from "../AppSidebar";
import { renderWithProviders } from "@/test/test-utils";
import { SidebarProvider } from "@/components/ui/sidebar";

// Mock auth
vi.mock("@/lib/auth", () => ({
  logout: vi.fn(),
}));

const mockItems = [
  { title: "Dashboard", url: "/dashboard", icon: Activity },
  { title: "Analytics", url: "/analytics", icon: BarChart3 },
  { title: "Users", url: "/user-management", icon: Users },
];

const renderSidebar = () => {
  return renderWithProviders(
    <SidebarProvider>
      <AppSidebar items={mockItems} />
    </SidebarProvider>
  );
};

describe("AppSidebar", () => {
  it("renders all navigation items", () => {
    renderSidebar();

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Analytics")).toBeInTheDocument();
    expect(screen.getByText("Users")).toBeInTheDocument();
  });

  it("renders logout button", () => {
    renderSidebar();

    expect(screen.getByText("Logout")).toBeInTheDocument();
  });

  it("renders the correct number of nav items", () => {
    renderSidebar();

    const navLinks = screen.getAllByRole("link");
    expect(navLinks).toHaveLength(3);
  });

  it("renders with correct URLs", () => {
    renderSidebar();

    const links = screen.getAllByRole("link");
    expect(links[0]).toHaveAttribute("href", "/dashboard");
    expect(links[1]).toHaveAttribute("href", "/analytics");
    expect(links[2]).toHaveAttribute("href", "/user-management");
  });
});
