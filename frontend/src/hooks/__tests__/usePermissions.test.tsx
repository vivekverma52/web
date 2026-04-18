import { describe, it, expect, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import {
  usePermissions,
  usePermissionById,
  useCreatePermission,
  useUpdatePermission,
  useDeletePermission,
  useBulkCreatePermissions,
} from "../usePermissions";
import { createQueryWrapper } from "@/test/test-utils";

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(),
}));

import { apiFetch } from "@/lib/api";

describe("usePermissions", () => {
  it("fetches permissions successfully", async () => {
    const mockPermissions = [
      { id: 1, permissionName: "/dashboard", description: "Dashboard access", createdOn: null },
      { id: 2, permissionName: "/analytics", description: "Analytics access", createdOn: null },
    ];

    vi.mocked(apiFetch).mockResolvedValueOnce(mockPermissions);

    const { result } = renderHook(() => usePermissions(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toHaveLength(2);
  });

  it("fetches permissions with search", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce([]);

    renderHook(() => usePermissions("dashboard"), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(apiFetch).toHaveBeenCalledWith("/permissions?search=dashboard");
    });
  });
});

describe("usePermissionById", () => {
  it("fetches a single permission by ID", async () => {
    const mockPermission = { id: 1, permissionName: "/dashboard", description: "Dashboard" };

    vi.mocked(apiFetch).mockResolvedValueOnce(mockPermission);

    const { result } = renderHook(() => usePermissionById(1), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(mockPermission);
  });

  it("does not fetch when id is 0", () => {
    const { result } = renderHook(() => usePermissionById(0), {
      wrapper: createQueryWrapper(),
    });

    expect(result.current.isFetching).toBe(false);
  });
});

describe("useCreatePermission", () => {
  it("creates a permission", async () => {
    const payload = { permissionName: "/settings", description: "Settings access" };

    vi.mocked(apiFetch).mockResolvedValueOnce({ id: 5, ...payload, createdOn: null });

    const { result } = renderHook(() => useCreatePermission(), {
      wrapper: createQueryWrapper(),
    });

    result.current.mutate(payload);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(apiFetch).toHaveBeenCalledWith("/permissions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  });
});

describe("useUpdatePermission", () => {
  it("updates a permission", async () => {
    const payload = { id: 1, permissionName: "/dashboard-v2", description: "Updated" };

    vi.mocked(apiFetch).mockResolvedValueOnce({ ...payload, createdOn: null });

    const { result } = renderHook(() => useUpdatePermission(), {
      wrapper: createQueryWrapper(),
    });

    result.current.mutate(payload);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    // Should only send permissionName and description (not id in body)
    expect(apiFetch).toHaveBeenCalledWith("/permissions/1", {
      method: "PUT",
      body: JSON.stringify({
        permissionName: "/dashboard-v2",
        description: "Updated",
      }),
    });
  });
});

describe("useDeletePermission", () => {
  it("deletes a permission", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useDeletePermission(), {
      wrapper: createQueryWrapper(),
    });

    result.current.mutate(1);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
  });
});

describe("useBulkCreatePermissions", () => {
  it("creates permissions for all available pages", async () => {
    // Mock all apiFetch calls to succeed
    vi.mocked(apiFetch).mockResolvedValue({ id: 1, permissionName: "test", description: "test" });

    const { result } = renderHook(() => useBulkCreatePermissions(), {
      wrapper: createQueryWrapper(),
    });

    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data!.created).toBeGreaterThan(0);
  });

  it("counts skipped permissions on error", async () => {
    // Make all calls fail
    vi.mocked(apiFetch).mockRejectedValue(new Error("Already exists"));

    const { result } = renderHook(() => useBulkCreatePermissions(), {
      wrapper: createQueryWrapper(),
    });

    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data!.skipped).toBeGreaterThan(0);
    expect(result.current.data!.created).toBe(0);
  });
});
