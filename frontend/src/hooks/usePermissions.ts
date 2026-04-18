import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { Permission, CreatePermissionPayload, UpdatePermissionPayload } from "@/types/userManagement";
import { AVAILABLE_PAGES } from "@/types/userManagement";

const PERMISSIONS_ENDPOINT = "/permissions";

export const usePermissions = (search?: string) => {
  return useQuery({
    queryKey: ["permissions", search],
    queryFn: async () => {
      const params = search ? `?search=${encodeURIComponent(search)}` : "";
      return apiFetch<Permission[]>(`${PERMISSIONS_ENDPOINT}${params}`);
    },
  });
};

export const usePermissionById = (id: number) => {
  return useQuery({
    queryKey: ["permissions", id],
    queryFn: () => apiFetch<Permission>(`${PERMISSIONS_ENDPOINT}/${id}`),
    enabled: !!id,
  });
};

export const useCreatePermission = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreatePermissionPayload) =>
      apiFetch<Permission>(PERMISSIONS_ENDPOINT, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
};

export const useUpdatePermission = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdatePermissionPayload) =>
      apiFetch<Permission>(`${PERMISSIONS_ENDPOINT}/${payload.id}`, {
        method: "PUT",
        body: JSON.stringify({
          permissionName: payload.permissionName,
          description: payload.description,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
};

export const useDeletePermission = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch<void>(`${PERMISSIONS_ENDPOINT}/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
};

// Bulk create permissions for all pages in AVAILABLE_PAGES
export const useBulkCreatePermissions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<{ created: number; skipped: number }> => {
      let created = 0;
      let skipped = 0;
      for (const page of AVAILABLE_PAGES) {
        try {
          await apiFetch<Permission>(PERMISSIONS_ENDPOINT, {
            method: "POST",
            body: JSON.stringify({
              permissionName: page.url,
              description: `Access to ${page.name}`,
            }),
          });
          created++;
        } catch {
          skipped++;
        }
      }
      return { created, skipped };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
};
