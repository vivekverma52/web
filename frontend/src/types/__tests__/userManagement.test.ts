import { describe, it, expect } from "vitest";
import { AVAILABLE_PAGES } from "../userManagement";
import type {
  User,
  Role,
  Permission,
  CreateUserPayload,
  UpdateUserPayload,
  CreateRolePayload,
  UpdateRolePayload,
  CreatePermissionPayload,
  UpdatePermissionPayload,
} from "../userManagement";

describe("userManagement types", () => {
  describe("AVAILABLE_PAGES", () => {
    it("contains all required pages", () => {
      const urls = AVAILABLE_PAGES.map((p) => p.url);

      expect(urls).toContain("/turret-location");
      expect(urls).toContain("/dashboard");
      expect(urls).toContain("/analytics");
      expect(urls).toContain("/devices");
      expect(urls).toContain("/user-management");
      expect(urls).toContain("/profile");
      expect(urls).toContain("/alerts");
      expect(urls).toContain("/settings");
      expect(urls).toContain("/host-config");
    });

    it("contains all report pages", () => {
      const urls = AVAILABLE_PAGES.map((p) => p.url);

      expect(urls).toContain("/reports/login-logout-audit");
      expect(urls).toContain("/reports/call-audit");
      expect(urls).toContain("/reports/ip-phone-audit");
      expect(urls).toContain("/reports/ip-phone-disconnect");
      expect(urls).toContain("/reports/turret-disconnect");
    });

    it("has 14 pages total", () => {
      expect(AVAILABLE_PAGES).toHaveLength(14);
    });

    it("each page has url and name", () => {
      AVAILABLE_PAGES.forEach((page) => {
        expect(page.url).toBeTruthy();
        expect(page.name).toBeTruthy();
        expect(typeof page.url).toBe("string");
        expect(typeof page.name).toBe("string");
      });
    });

    it("all urls start with /", () => {
      AVAILABLE_PAGES.forEach((page) => {
        expect(page.url.startsWith("/")).toBe(true);
      });
    });

    it("has no duplicate urls", () => {
      const urls = AVAILABLE_PAGES.map((p) => p.url);
      const uniqueUrls = new Set(urls);
      expect(uniqueUrls.size).toBe(urls.length);
    });
  });

  describe("Type shape validation (runtime checks)", () => {
    it("User shape is correct", () => {
      const user: User = {
        id: 1,
        username: "admin",
        name: "Admin User",
        phoneNo: "1234567890",
        gender: "Male",
        locationId: 1,
        active: true,
        roles: [{ id: 1, roleName: "ADMIN" }],
        roleName: ["ADMIN"],
        roleIds: [1],
        createdOn: "2024-01-01",
      };

      expect(user.id).toBe(1);
      expect(user.username).toBe("admin");
      expect(user.roles).toHaveLength(1);
    });

    it("Role shape is correct", () => {
      const role: Role = { id: 1, roleName: "ADMIN" };
      expect(role.id).toBe(1);
      expect(role.roleName).toBe("ADMIN");
    });

    it("Permission shape is correct", () => {
      const perm: Permission = {
        id: 1,
        permissionName: "/dashboard",
        description: "Dashboard access",
        createdOn: "2024-01-01",
      };
      expect(perm.permissionName).toBe("/dashboard");
    });

    it("CreateUserPayload has all required fields", () => {
      const payload: CreateUserPayload = {
        name: "New User",
        username: "newuser",
        password: "pass123",
        phoneNo: "1234567890",
        gender: "Male",
        locationId: 1,
        roleIds: [1, 2],
      };

      expect(payload.username).toBeTruthy();
      expect(payload.password).toBeTruthy();
      expect(payload.roleIds).toHaveLength(2);
    });

    it("UpdateUserPayload allows partial fields", () => {
      const payload: UpdateUserPayload = {
        id: 1,
        username: "admin",
        roleIds: [1],
      };

      expect(payload.id).toBe(1);
      expect(payload.name).toBeUndefined();
      expect(payload.password).toBeUndefined();
    });

    it("CreateRolePayload shape is correct", () => {
      const payload: CreateRolePayload = {
        rolename: "EDITOR",
        description: "Editor role",
        permissionIds: [1, 2, 3],
      };

      expect(payload.rolename).toBe("EDITOR");
      expect(payload.permissionIds).toHaveLength(3);
    });

    it("CreatePermissionPayload shape is correct", () => {
      const payload: CreatePermissionPayload = {
        permissionName: "/settings",
        description: "Settings access",
      };

      expect(payload.permissionName).toBe("/settings");
    });

    it("UpdatePermissionPayload shape is correct", () => {
      const payload: UpdatePermissionPayload = {
        id: 1,
        permissionName: "/settings-v2",
        description: "Updated settings",
      };

      expect(payload.id).toBe(1);
    });
  });
});
