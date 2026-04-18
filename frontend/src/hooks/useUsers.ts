import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ENDPOINTS } from "@/lib/api";
import type { User, CreateUserPayload, UpdateUserPayload } from "@/types/userManagement";

// Add endpoints to api.ts
const USERS_ENDPOINT = "/users";

export const useUsers = (search?: string) => {
  return useQuery({
    queryKey: ["users", search],
    queryFn: async () => {
      const params = search ? `?search=${encodeURIComponent(search)}` : "";
      return apiFetch<User[]>(`${USERS_ENDPOINT}${params}`);
    },
  });
};

export const useCreateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateUserPayload) =>
      apiFetch<User>(USERS_ENDPOINT, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.refetchQueries({ queryKey: ["users"] });
    },
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: UpdateUserPayload) =>
      apiFetch<User>(`${USERS_ENDPOINT}/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      queryClient.refetchQueries({ queryKey: ["users"] });
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch<void>(`${USERS_ENDPOINT}/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.refetchQueries({ queryKey: ["users"] });
    },
  });
};
