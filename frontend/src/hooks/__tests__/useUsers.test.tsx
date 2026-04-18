import { describe, it, expect, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useUsers, useCreateUser, useUpdateUser, useDeleteUser } from "../useUsers";
import { createQueryWrapper } from "@/test/test-utils";

// Mock the API module
vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(),
  ENDPOINTS: {
    TURRETS: "/turrets",
    DEVICES: "/ipPhones",
  },
}));

import { apiFetch } from "@/lib/api";

describe("useUsers", () => {
  it("fetches users successfully", async () => {
    const mockUsers = [
      { id: 1, username: "admin", name: "Admin User", active: true },
      { id: 2, username: "user1", name: "Normal User", active: true },
    ];

    vi.mocked(apiFetch).mockResolvedValueOnce(mockUsers);

    const { result } = renderHook(() => useUsers(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(mockUsers);
  });

  it("fetches users with search parameter", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce([]);

    renderHook(() => useUsers("admin"), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(apiFetch).toHaveBeenCalledWith("/users?search=admin");
    });
  });

  it("fetches users without search parameter", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce([]);

    renderHook(() => useUsers(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(apiFetch).toHaveBeenCalledWith("/users");
    });
  });

  it("handles fetch error", async () => {
    vi.mocked(apiFetch).mockRejectedValueOnce(new Error("Network error"));

    const { result } = renderHook(() => useUsers(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });
});

describe("useCreateUser", () => {
  it("creates a user and invalidates cache", async () => {
    const newUser = {
      name: "New User",
      username: "newuser",
      password: "pass123",
      phoneNo: "1234567890",
      gender: "Male",
      locationId: 1,
      roleIds: [1],
    };

    vi.mocked(apiFetch).mockResolvedValueOnce({ id: 3, ...newUser });

    const { result } = renderHook(() => useCreateUser(), {
      wrapper: createQueryWrapper(),
    });

    result.current.mutate(newUser);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(apiFetch).toHaveBeenCalledWith("/users", {
      method: "POST",
      body: JSON.stringify(newUser),
    });
  });
});

describe("useUpdateUser", () => {
  it("updates a user", async () => {
    const payload = {
      id: 1,
      username: "admin",
      roleIds: [1, 2],
      name: "Updated Admin",
    };

    vi.mocked(apiFetch).mockResolvedValueOnce({ ...payload, active: true });

    const { result } = renderHook(() => useUpdateUser(), {
      wrapper: createQueryWrapper(),
    });

    result.current.mutate(payload);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(apiFetch).toHaveBeenCalledWith("/users/1", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  });
});

describe("useDeleteUser", () => {
  it("deletes a user", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useDeleteUser(), {
      wrapper: createQueryWrapper(),
    });

    result.current.mutate(1);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(apiFetch).toHaveBeenCalledWith("/users/1", { method: "DELETE" });
  });
});
