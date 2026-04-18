import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { Role, CreateRolePayload, UpdateRolePayload } from "@/types/userManagement";

const ROLES_ENDPOINT = "/roles";

interface ApiRole {
  roleName: string;
  id: number;
  roleIds: null;
  permissionIds: number[];
}

// Helper function to fetch all roles (can be used outside React components)
export const getAllRoles = async (): Promise<Role[]> => {
  try {
    const apiRoles = await apiFetch<ApiRole[]>(ROLES_ENDPOINT);
    
    // Transform API response to match Role type
    return apiRoles.map(role => ({
      id: role.id,
      name: role.roleName,
      roleName: role.roleName, // Add roleName for backward compatibility
      // Add other fields if your Role type has them
    })) as Role[];
  } catch (error) {
    console.error("Failed to fetch roles:", error);
    throw error;
  }
};

// Hook for getting all roles (no search)
export const useAllRoles = () => {
  return useQuery({
    queryKey: ["roles", "all"],
    queryFn: getAllRoles,
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });
}


export const useRoles = (search?: string) => {
  return useQuery({
    queryKey: ["roles", search],
    queryFn: async () => {
      const params = search ? `?search=${encodeURIComponent(search)}` : "";
      return apiFetch<Role[]>(`${ROLES_ENDPOINT}${params}`);
    },
    
  });
};

export const useCreateRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRolePayload) =>
      apiFetch<Role>(ROLES_ENDPOINT, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
};

export const useUpdateRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateRolePayload) =>
      apiFetch<Role>(`${ROLES_ENDPOINT}/${payload.id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
};

export const useDeleteRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch<void>(`${ROLES_ENDPOINT}/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
};
