import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ENDPOINTS } from "@/lib/api";

export interface LocationOption {
  id: number;
  cityName: string;
  latitude: string;
  longitude: string;
}

export interface CreateLocationPayload {
  cityName: string;
  latitude: string;
  longitude: string;
}

export interface UpdateLocationPayload {
  id: number;
  cityName: string;
  latitude: string;
  longitude: string;
}

export const useLocations = () => {
  return useQuery({
    queryKey: ["locations"],
    queryFn: () => apiFetch<LocationOption[]>(ENDPOINTS.LOCATIONS),
  });
};

export const useCreateLocation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateLocationPayload) =>
      apiFetch<LocationOption>(ENDPOINTS.LOCATIONS, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.refetchQueries({ queryKey: ["locations"] });
    },
  });
};

export const useUpdateLocation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: UpdateLocationPayload) =>
      apiFetch<LocationOption>(`${ENDPOINTS.LOCATIONS}/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      queryClient.refetchQueries({ queryKey: ["locations"] });
    },
  });
};

export const useDeleteLocation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch<void>(`${ENDPOINTS.LOCATIONS}/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.refetchQueries({ queryKey: ["locations"] });
    },
  });
};
