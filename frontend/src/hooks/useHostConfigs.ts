import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ENDPOINTS } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export interface HostConfig {
  id: string;
  hostName: string;
  ipAddress: string;
}

interface HostConfigResponse {
  totalItems: number;
  data: HostConfig[];
  success: boolean;
  totalPages: number;
  message: string;
  currentPage: number;
}

export const useHostConfigs = (page = 0, size = 10) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch host configs with server-side pagination
  const {
    data: hostConfigsResponse,
    isLoading,
    error,
    refetch,
  } = useQuery<HostConfigResponse>({
    queryKey: ["hostConfigs", page, size],
    queryFn: () =>
      apiFetch<HostConfigResponse>(
        `${ENDPOINTS.HOST_IP_CONFIGS_GET_ALL}?page=${page}&size=${size}`
      ),
  });

  const hostConfigs = hostConfigsResponse?.data || [];
  const totalItems = hostConfigsResponse?.totalItems ?? 0;

  // Get by IP address
  const getByIpMutation = useMutation({
    mutationFn: (ipAddress: string) =>
      apiFetch<HostConfig>(`${ENDPOINTS.HOST_IP_CONFIGS_BY_IP}/${ipAddress}`),
    onError: (error: Error) => {
      toast({
        title: "Failed to fetch host config",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  // Add host config mutation
  const addHostConfigMutation = useMutation({
    mutationFn: (newConfig: Partial<HostConfig>) =>
      apiFetch<HostConfig>(ENDPOINTS.HOST_IP_CONFIGS, {
        method: "POST",
        body: JSON.stringify(newConfig),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hostConfigs"] });
      toast({
        title: "Host config added",
        description: "Host IP configuration has been created successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to add host config",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  // Update host config mutation
  const updateHostConfigMutation = useMutation({
    mutationFn: ({ id, updatedFields }: { id: string; updatedFields: Partial<HostConfig> }) =>
      apiFetch<HostConfig>(`${ENDPOINTS.HOST_IP_CONFIGS}/${id}`, {
        method: "PUT",
        body: JSON.stringify(updatedFields),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hostConfigs"] });
      toast({
        title: "Host config updated",
        description: "Host IP configuration has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update host config",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  // Delete host config mutation
  const deleteHostConfigMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`${ENDPOINTS.HOST_IP_CONFIGS}/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hostConfigs"] });
      toast({
        title: "Host config deleted",
        description: "Host IP configuration has been deleted successfully.",
        variant: "destructive",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete host config",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  return {
    hostConfigs,
    totalItems,
    isLoading,
    error,
    refetch,
    addHostConfig: addHostConfigMutation.mutate,
    updateHostConfig: updateHostConfigMutation.mutate,
    deleteHostConfig: deleteHostConfigMutation.mutate,
    getByIp: getByIpMutation.mutateAsync,
    isAdding: addHostConfigMutation.isPending,
    isUpdating: updateHostConfigMutation.isPending,
    isDeleting: deleteHostConfigMutation.isPending,
  };
};
