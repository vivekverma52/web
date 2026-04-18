// User Management Types

export interface Permission {
  id: number;
  permissionName: string;
  description: string;
  createdOn: string | null;
}


export interface Role {
  id: number;
  roleName: string;
}

export interface User {
  id: number;
  username: string;
  name: string | null;
  phoneNo: string | null;
  turretName: string | null;
  gender: string | null;
  locationId: number | null;
  active: boolean;
  roles: Role[];
  roleName: string[];
  roleIds: number[] | null;
  createdOn: string | null;
}

// Create/Update payloads
export interface CreateUserPayload {
  name: string;
  username: string;
  password: string;
  phoneNo: string;
  gender: string;
  locationId: number;
  roleIds: number[];
}

export interface UpdateUserPayload {
  id: number;
  name?: string;
  username: string;
  password?: string;
  phoneNo?: string;
  turretName?: string;
  gender?: string;
  locationId?: number;
  active?: boolean;
  roleIds: number[];
}

export interface CreateRolePayload {
  rolename: string;
  description: string;
  permissionIds: number[];
}

export interface UpdateRolePayload {
  id: number;
  name: string;
  description: string;
  permissionIds: number[];
}

export interface CreatePermissionPayload {
  permissionName: string;
  description: string;
}

export interface UpdatePermissionPayload {
  id: number;
  permissionName: string;
  description: string;
}

// Role-Permission Assignment Response Types
export interface RolePermissionAssignResponse {
  success: boolean;
  message: string;
  role: string;
  permission: string;
}

export interface RolePermissionBatchResponse {
  success: boolean;
  message: string;
  role: string;
  requestedCount: number;
}

export interface RolePermissionsResponse {
  success: boolean;
  role: string;
  permissions: string[];
  count: number;
}

export interface RolePermissionSetResponse {
  success: boolean;
  message: string;
  role: string;
  permissionCount: number;
}

export interface RolePermissionCheckResponse {
  success: boolean;
  role: string;
  permission: string;
  hasPermission: boolean;
}

export interface PermissionRolesResponse {
  success: boolean;
  permission: string;
  roles: string[];
  count: number;
}

// Available pages for permission assignment
export const AVAILABLE_PAGES = [
  { url: "/turret-location", name: "Turret Location" },
  { url: "/dashboard", name: "Turrets" },
  { url: "/analytics", name: "Turret Management" },
  { url: "/devices", name: "Devices" },
  { url: "/reports/login-logout-audit", name: "Login/Logout Audit" },
  { url: "/reports/call-audit", name: "Turret Call Audit" },
  { url: "/reports/ip-phone-audit", name: "IP Phone Audit" },
  { url: "/reports/ip-phone-disconnect", name: "IP Disconnect" },
  { url: "/reports/turret-disconnect", name: "Turret Disconnect" },
  { url: "/alerts", name: "Alerts" },
  { url: "/settings", name: "Settings" },
  { url: "/user-management", name: "User Management" },
  { url: "/host-config", name: "Host Config Details" },
  { url: "/profile", name: "Profile" },
] as const;
