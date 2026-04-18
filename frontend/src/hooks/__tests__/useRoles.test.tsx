import { describe, it, expect, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useRoles, useAllRoles, useCreateRole, useUpdateRole, useDeleteRole } from "../useRoles";
import { createQueryWrapper } from "@/test/test-utils";

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(),
}));

import { apiFetch } from "@/lib/api";

describe("useRoles", () => {
  it("fetches roles successfully", async () => {
    const mockRoles = [
      { id: 1, roleName: "ADMIN" },
      { id: 2, roleName: "USER" },
    ];

    vi.mocked(apiFetch).mockResolvedValueOnce(mockRoles);

    const { result } = renderHook(() => useRoles(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(mockRoles);
  });

  it("fetches roles with search parameter", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce([]);

    renderHook(() => useRoles("admin"), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(apiFetch).toHaveBeenCalledWith("/roles?search=admin");
    });
  });
});

describe("useAllRoles", () => {
  it("fetches and transforms all roles", async () => {
    const apiRoles = [
      { id: 1, roleName: "ADMIN", roleIds: null, permissionIds: [1, 2] },
      { id: 2, roleName: "USER", roleIds: null, permissionIds: [1] },
    ];

    vi.mocked(apiFetch).mockResolvedValueOnce(apiRoles);

    const { result } = renderHook(() => useAllRoles(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toHaveLength(2);
    expect(result.current.data![0].roleName).toBe("ADMIN");
  });
});

describe("useCreateRole", () => {
  it("creates a role", async () => {
    const payload = { rolename: "EDITOR", description: "Editor role", permissionIds: [1] };

    vi.mocked(apiFetch).mockResolvedValueOnce({ id: 3, roleName: "EDITOR" });

    const { result } = renderHook(() => useCreateRole(), {
      wrapper: createQueryWrapper(),
    });

    result.current.mutate(payload);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(apiFetch).toHaveBeenCalledWith("/roles", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  });
});

describe("useUpdateRole", () => {
  it("updates a role", async () => {
    const payload = { id: 1, name: "SUPER_ADMIN", description: "Updated", permissionIds: [1, 2, 3] };

    vi.mocked(apiFetch).mockResolvedValueOnce({ id: 1, roleName: "SUPER_ADMIN" });

    const { result } = renderHook(() => useUpdateRole(), {
      wrapper: createQueryWrapper(),
    });

    result.current.mutate(payload);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
  });
});

describe("useDeleteRole", () => {
  it("deletes a role", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useDeleteRole(), {
      wrapper: createQueryWrapper(),
    });

    result.current.mutate(1);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(apiFetch).toHaveBeenCalledWith("/roles/1", { method: "DELETE" });
  });
});
