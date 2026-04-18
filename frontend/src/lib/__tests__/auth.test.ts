import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  login,
  logout,
  getAccessToken,
  getRefreshToken,
  getUser,
  isAuthenticated,
  getUserPermissions,
  hasPermission,
  decodeToken,
  isTokenExpiringSoon,
  refreshAccessToken,
  ensureValidToken,
} from "../auth";

// Mock fetch
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

describe("auth module", () => {
  beforeEach(() => {
    localStorage.clear();
    mockFetch.mockReset();
  });

  describe("decodeToken", () => {
    it("decodes a valid JWT token", () => {
      // Create a test JWT: header.payload.signature
      const payload = { exp: 9999999999, sub: "user1", role: "admin" };
      const encoded = btoa(JSON.stringify(payload));
      const token = `header.${encoded}.signature`;

      const decoded = decodeToken(token);
      expect(decoded).not.toBeNull();
      expect(decoded!.exp).toBe(9999999999);
      expect(decoded!.sub).toBe("user1");
    });

    it("returns null for invalid token", () => {
      expect(decodeToken("invalid")).toBeNull();
    });

    it("returns null for empty string", () => {
      expect(decodeToken("")).toBeNull();
    });
  });

  describe("isTokenExpiringSoon", () => {
    it("returns true when token is expired", () => {
      const payload = { exp: Math.floor(Date.now() / 1000) - 100 };
      const token = `h.${btoa(JSON.stringify(payload))}.s`;
      expect(isTokenExpiringSoon(token)).toBe(true);
    });

    it("returns true when token expires within 60 seconds", () => {
      const payload = { exp: Math.floor(Date.now() / 1000) + 30 };
      const token = `h.${btoa(JSON.stringify(payload))}.s`;
      expect(isTokenExpiringSoon(token)).toBe(true);
    });

    it("returns false when token has more than 60 seconds left", () => {
      const payload = { exp: Math.floor(Date.now() / 1000) + 300 };
      const token = `h.${btoa(JSON.stringify(payload))}.s`;
      expect(isTokenExpiringSoon(token)).toBe(false);
    });

    it("returns true for invalid token", () => {
      expect(isTokenExpiringSoon("invalid")).toBe(true);
    });
  });

  describe("getAccessToken", () => {
    it("returns token from localStorage", () => {
      localStorage.setItem("auth_token", "test-token");
      expect(getAccessToken()).toBe("test-token");
    });

    it("returns null when no token exists", () => {
      expect(getAccessToken()).toBeNull();
    });
  });

  describe("getRefreshToken", () => {
    it("returns refresh token from localStorage", () => {
      localStorage.setItem("refresh_token", "test-refresh");
      expect(getRefreshToken()).toBe("test-refresh");
    });

    it("returns null when no refresh token exists", () => {
      expect(getRefreshToken()).toBeNull();
    });
  });

  describe("getUser", () => {
    it("returns parsed user from localStorage", () => {
      const user = { id: 1, username: "admin", permissions: ["/dashboard"] };
      localStorage.setItem("auth_user", JSON.stringify(user));

      const result = getUser();
      expect(result).toEqual(user);
    });

    it("returns null when no user exists", () => {
      expect(getUser()).toBeNull();
    });
  });

  describe("isAuthenticated", () => {
    it("returns true when token exists", () => {
      localStorage.setItem("auth_token", "some-token");
      expect(isAuthenticated()).toBe(true);
    });

    it("returns false when no token exists", () => {
      expect(isAuthenticated()).toBe(false);
    });
  });

  describe("getUserPermissions", () => {
    it("returns permissions from stored user", () => {
      const user = { id: 1, username: "admin", permissions: ["/dashboard", "/analytics"] };
      localStorage.setItem("auth_user", JSON.stringify(user));

      expect(getUserPermissions()).toEqual(["/dashboard", "/analytics"]);
    });

    it("returns empty array when no user exists", () => {
      expect(getUserPermissions()).toEqual([]);
    });

    it("returns empty array when user has no permissions", () => {
      const user = { id: 1, username: "admin" };
      localStorage.setItem("auth_user", JSON.stringify(user));
      expect(getUserPermissions()).toEqual([]);
    });
  });

  describe("hasPermission", () => {
    it("returns true when user has the permission", () => {
      const user = { id: 1, username: "admin", permissions: ["/dashboard", "/analytics"] };
      localStorage.setItem("auth_user", JSON.stringify(user));

      expect(hasPermission("/dashboard")).toBe(true);
    });

    it("returns false when user does not have the permission", () => {
      const user = { id: 1, username: "admin", permissions: ["/dashboard"] };
      localStorage.setItem("auth_user", JSON.stringify(user));

      expect(hasPermission("/analytics")).toBe(false);
    });

    it("returns false when no user exists", () => {
      expect(hasPermission("/dashboard")).toBe(false);
    });
  });

  describe("login", () => {
    it("sends credentials and stores tokens on success", async () => {
      const mockResponse = {
        access_token: "access-123",
        refresh_token: "refresh-456",
        user: { id: 1, username: "admin", permissions: ["/dashboard"] },
        expires_in: 3600,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await login({ username: "admin", password: "pass" });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining("/auth/login"),
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ username: "admin", password: "pass" }),
        })
      );

      expect(result.access_token).toBe("access-123");
      expect(localStorage.getItem("auth_token")).toBe("access-123");
      expect(localStorage.getItem("refresh_token")).toBe("refresh-456");
    });

    it("throws error on invalid credentials", async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 401 });

      await expect(login({ username: "bad", password: "bad" })).rejects.toThrow(
        "Invalid credentials"
      );
    });
  });

  describe("logout", () => {
    it("clears all auth data from localStorage", async () => {
      localStorage.setItem("auth_token", "token");
      localStorage.setItem("refresh_token", "refresh");
      localStorage.setItem("auth_user", JSON.stringify({ username: "admin" }));

      mockFetch.mockResolvedValueOnce({ ok: true });

      await logout();

      expect(localStorage.getItem("auth_token")).toBeNull();
      expect(localStorage.getItem("refresh_token")).toBeNull();
      expect(localStorage.getItem("auth_user")).toBeNull();
    });

    it("clears auth data even if API call fails", async () => {
      localStorage.setItem("auth_token", "token");
      localStorage.setItem("refresh_token", "refresh");
      localStorage.setItem("auth_user", "{}");

      mockFetch.mockRejectedValueOnce(new Error("Network error"));

      await logout();

      expect(localStorage.getItem("auth_token")).toBeNull();
    });
  });

  describe("refreshAccessToken", () => {
    it("refreshes and stores new tokens on success", async () => {
      localStorage.setItem("refresh_token", "old-refresh");

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          access_token: "new-access",
          refresh_token: "new-refresh",
          token_type: "Bearer",
          expires_in: 3600,
        }),
      });

      const result = await refreshAccessToken();

      expect(result).not.toBeNull();
      expect(result!.access_token).toBe("new-access");
      expect(localStorage.getItem("auth_token")).toBe("new-access");
      expect(localStorage.getItem("refresh_token")).toBe("new-refresh");
    });

    it("returns null when no refresh token exists", async () => {
      const result = await refreshAccessToken();
      expect(result).toBeNull();
    });

    it("returns null and logs out on refresh failure", async () => {
      localStorage.setItem("refresh_token", "old-refresh");
      localStorage.setItem("auth_token", "old-access");

      mockFetch.mockResolvedValueOnce({ ok: false, status: 401 });

      const result = await refreshAccessToken();
      expect(result).toBeNull();
    });
  });

  describe("ensureValidToken", () => {
    it("returns existing token if not expiring soon", async () => {
      const payload = { exp: Math.floor(Date.now() / 1000) + 300 };
      const token = `h.${btoa(JSON.stringify(payload))}.s`;
      localStorage.setItem("auth_token", token);

      const result = await ensureValidToken();
      expect(result).toBe(token);
    });

    it("returns null when no token exists", async () => {
      const result = await ensureValidToken();
      expect(result).toBeNull();
    });
  });
});
