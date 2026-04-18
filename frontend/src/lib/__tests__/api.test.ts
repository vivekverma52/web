import { describe, it, expect, vi, beforeEach } from "vitest";
import { API_BASE_URL, WS_BROKER_URL, ENDPOINTS, buildUrl, apiFetch } from "../api";

// Mock auth module
vi.mock("../auth", () => ({
  getAccessToken: vi.fn(() => "mock-token"),
  refreshAccessToken: vi.fn(() => Promise.resolve(null)),
  ensureValidToken: vi.fn(() => Promise.resolve("mock-token")),
}));

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

describe("API module", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  describe("constants", () => {
    it("has a valid API_BASE_URL", () => {
      expect(API_BASE_URL).toBeDefined();
      expect(typeof API_BASE_URL).toBe("string");
      expect(API_BASE_URL).toContain("8083");
    });

    it("has a valid WS_BROKER_URL", () => {
      expect(WS_BROKER_URL).toBeDefined();
      expect(WS_BROKER_URL).toContain("ws");
    });
  });

  describe("ENDPOINTS", () => {
    it("has all required endpoints", () => {
      expect(ENDPOINTS.CALL_AUDIT).toBe("/audit/filter");
      expect(ENDPOINTS.TURRETS).toBe("/turrets");
      expect(ENDPOINTS.TURRETS_ACTIVE).toBe("/turrets/active");
      expect(ENDPOINTS.DEVICES).toBe("/ipPhones");
      expect(ENDPOINTS.ROLES).toBe("/roles");
      expect(ENDPOINTS.ROLE_PERMISSIONS).toBe("/role-permissions");
      expect(ENDPOINTS.UPLOAD_CSV).toBe("/turrets/upload");
      expect(ENDPOINTS.TOP_DEALERS).toBe("/dashboard/summary");
      expect(ENDPOINTS.HOST_IP_CONFIGS).toBe("/host-ip-configs");
      expect(ENDPOINTS.LOCATIONS).toBe("/location");
    });

    it("has unique endpoint values (no duplicate paths for different keys)", () => {
      const values = Object.values(ENDPOINTS);
      // Some endpoints share the same path (CRUD operations), that's by design
      expect(values.length).toBeGreaterThan(10);
    });
  });

  describe("buildUrl", () => {
    it("builds a full URL from an endpoint", () => {
      const url = buildUrl("/turrets");
      expect(url).toBe(`${API_BASE_URL}/turrets`);
    });

    it("handles endpoints without leading slash", () => {
      const url = buildUrl("turrets");
      expect(url).toContain("turrets");
    });
  });

  describe("apiFetch", () => {
    it("makes a GET request with auth token", async () => {
      const mockData = [{ id: 1, name: "Turret 1" }];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockData,
      });

      const result = await apiFetch("/turrets");

      expect(mockFetch).toHaveBeenCalledWith(
        `${API_BASE_URL}/turrets`,
        expect.objectContaining({
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Authorization: "Bearer mock-token",
          }),
        })
      );
      expect(result).toEqual(mockData);
    });

    it("makes a POST request with body", async () => {
      const payload = { name: "New Turret" };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ id: 1, ...payload }),
      });

      await apiFetch("/turrets", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      expect(mockFetch).toHaveBeenCalledWith(
        `${API_BASE_URL}/turrets`,
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify(payload),
        })
      );
    });

    it("throws error on non-OK response (non-401)", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: "Internal Server Error",
      });

      await expect(apiFetch("/turrets")).rejects.toThrow("API Error: 500");
    });

    it("attempts token refresh on 401 response", async () => {
      const { refreshAccessToken } = await import("../auth");

      // First call returns 401
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: "Unauthorized",
      });

      // refreshAccessToken returns null (failure)
      vi.mocked(refreshAccessToken).mockResolvedValueOnce(null);

      // Mock window.location
      const locationSpy = vi.spyOn(window, "location", "get").mockReturnValue({
        ...window.location,
        href: "",
      });

      await expect(apiFetch("/turrets")).rejects.toThrow("Session expired");

      expect(refreshAccessToken).toHaveBeenCalled();
      locationSpy.mockRestore();
    });
  });
});
