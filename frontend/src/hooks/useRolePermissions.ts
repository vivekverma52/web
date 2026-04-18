import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type {
  RolePermissionAssignResponse,
  RolePermissionBatchResponse,
  RolePermissionsResponse,
  RolePermissionSetResponse,
  RolePermissionCheckResponse,
  PermissionRolesResponse,
} from "@/types/userManagement";

const BASE_ENDPOINT = "/permissions";

// Get all permissions assigned to a role
export const useRolePermissions = (roleName: string) => {
  return useQuery({
    queryKey: ["rolePermissions", roleName],
    queryFn: () =>
      apiFetch<RolePermissionsResponse>(
        `${BASE_ENDPOINT}/roles/${encodeURIComponent(roleName)}/permissions`
      ),
    enabled: !!roleName,
  });
};

// Add a single permission to a role
export const useAddPermissionToRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      roleName,
      permissionName,
    }: {
      roleName: string;
      permissionName: string;
    }) =>
      apiFetch<RolePermissionAssignResponse>(
        `${BASE_ENDPOINT}/roles/${encodeURIComponent(roleName)}/permissions/${encodeURIComponent(permissionName)}`,
        { method: "POST" }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["rolePermissions", variables.roleName],
      });
    },
  });
};

// Add multiple permissions to a role (batch)
export const useBatchAddPermissionsToRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      roleName,
      permissions,
    }: {
      roleName: string;
      permissions: string[];
    }) =>
      apiFetch<RolePermissionBatchResponse>(
        `${BASE_ENDPOINT}/roles/${encodeURIComponent(roleName)}/batch`,
        {
          method: "POST",
          body: JSON.stringify({ permissions }),
        }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["rolePermissions", variables.roleName],
      });
    },
  });
};

// Remove a permission from a role
export const useRemovePermissionFromRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      roleName,
      permissionName,
    }: {
      roleName: string;
      permissionName: string;
    }) =>
      apiFetch<RolePermissionAssignResponse>(
        `${BASE_ENDPOINT}/roles/${encodeURIComponent(roleName)}/permissions/${encodeURIComponent(permissionName)}`,
        { method: "DELETE" }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["rolePermissions", variables.roleName],
      });
    },
  });
};

// Set (replace all) permissions for a role
export const useSetRolePermissions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      roleName,
      permissions,
    }: {
      roleName: string;
      permissions: string[];
    }) =>
      apiFetch<RolePermissionSetResponse>(
        `${BASE_ENDPOINT}/roles/${encodeURIComponent(roleName)}/permissions`,
        {
          method: "PUT",
          body: JSON.stringify({ permissions }),
        }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["rolePermissions", variables.roleName],
      });
    },
  });
};

// Check if a role has a specific permission
export const useCheckRolePermission = (
  roleName: string,
  permissionName: string
) => {
  return useQuery({
    queryKey: ["rolePermissionCheck", roleName, permissionName],
    queryFn: () =>
      apiFetch<RolePermissionCheckResponse>(
        `${BASE_ENDPOINT}/roles/${encodeURIComponent(roleName)}/permissions/${encodeURIComponent(permissionName)}/check`
      ),
    enabled: !!roleName && !!permissionName,
  });
};

// Get all roles that have a specific permission
export const usePermissionRoles = (permissionName: string) => {
  return useQuery({
    queryKey: ["permissionRoles", permissionName],
    queryFn: () =>
      apiFetch<PermissionRolesResponse>(
        `${BASE_ENDPOINT}/permissions/${encodeURIComponent(permissionName)}/roles`
      ),
    enabled: !!permissionName,
  });
};
