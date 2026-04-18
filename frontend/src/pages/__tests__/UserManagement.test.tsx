import { describe, it, expect, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import UserManagement from "../UserManagement";
import { renderWithProviders } from "@/test/test-utils";

// Mock all hooks
vi.mock("@/hooks/useUsers", () => ({
  useUsers: vi.fn(() => ({
    data: [
      { id: 1, username: "admin", name: "Admin User", active: true, roles: [], roleName: [], roleIds: [], createdOn: null, phoneNo: null, gender: null, locationId: null },
      { id: 2, username: "user1", name: "Test User", active: true, roles: [], roleName: [], roleIds: [], createdOn: null, phoneNo: null, gender: null, locationId: null },
    ],
    isLoading: false,
  })),
  useCreateUser: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useUpdateUser: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useDeleteUser: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

vi.mock("@/hooks/useRoles", () => ({
  useRoles: vi.fn(() => ({
    data: [
      { id: 1, roleName: "ADMIN" },
      { id: 2, roleName: "USER" },
    ],
    isLoading: false,
  })),
  useAllRoles: vi.fn(() => ({
    data: [
      { id: 1, roleName: "ADMIN" },
      { id: 2, roleName: "USER" },
    ],
    isLoading: false,
  })),
  useCreateRole: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useUpdateRole: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useDeleteRole: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

vi.mock("@/hooks/usePermissions", () => ({
  usePermissions: vi.fn(() => ({
    data: [
      { id: 1, permissionName: "/dashboard", description: "Dashboard", createdOn: null },
    ],
    isLoading: false,
  })),
  useBulkCreatePermissions: vi.fn(() => ({
    mutateAsync: vi.fn().mockResolvedValue({ created: 5, skipped: 0 }),
    isPending: false,
  })),
  useCreatePermission: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useUpdatePermission: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useDeletePermission: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

// Mock debounce
vi.mock("@/hooks/useDebounce", () => ({
  useDebounce: (value: string) => value,
}));

describe("UserManagement Page", () => {
  it("renders the page with tabs", () => {
    renderWithProviders(<UserManagement />);

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveTextContent("Users");
    expect(tabs[1]).toHaveTextContent("Roles");
    expect(tabs[2]).toHaveTextContent("Permissions");
  });

  it("renders search input", () => {
    renderWithProviders(<UserManagement />);

    expect(screen.getByPlaceholderText("Search...")).toBeInTheDocument();
  });

  it("shows Add User button on users tab", () => {
    renderWithProviders(<UserManagement />);

    expect(screen.getByText("Add User")).toBeInTheDocument();
  });

  it("switches to roles tab", async () => {
    renderWithProviders(<UserManagement />);

    await userEvent.click(screen.getByRole("tab", { name: /Roles/i }));

    expect(screen.getByText("Add Role")).toBeInTheDocument();
  });

  it("switches to permissions tab", async () => {
    renderWithProviders(<UserManagement />);

    await userEvent.click(screen.getByRole("tab", { name: /Permissions/i }));

    expect(screen.getByText("Add Permission")).toBeInTheDocument();
    expect(screen.getByText("Create All Pages")).toBeInTheDocument();
  });

  it("updates search term on input", async () => {
    renderWithProviders(<UserManagement />);

    const searchInput = screen.getByPlaceholderText("Search...");
    await userEvent.type(searchInput, "admin");

    expect(searchInput).toHaveValue("admin");
  });
});
