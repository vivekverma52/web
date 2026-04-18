import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ENDPOINTS } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export interface TurretChannel {
  port: number | string;
  channel: number | string;
}

export interface Turret {
  id: string;
  turretId: string;
  name: string;
  turretName: string;
  ip: string;
  port: number | string;
  notificationIP: string;
  subscribePort: number | string;
  profileName: string;
  noOfChannel: number | string;
  longitude?: string;
  latitude?: string;
  officeLocation?: string | null;
  channels: TurretChannel[];
  isActive?: boolean;
  isDeleted?: boolean;
}

export const useTurrets = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all turrets
  const {
    data: turrets = [],
    isLoading,
    error,
    refetch,
  } = useQuery<Turret[]>({
    queryKey: ["turrets"],
    queryFn: () => apiFetch<Turret[]>(ENDPOINTS.TURRETS),
  });

  // Add turret mutation
  const addTurretMutation = useMutation({
    mutationFn: (newTurret: Partial<Turret>) => {
      const { isActive, isDeleted, id, ...rest } = newTurret as Turret;
      const payload = {
        ...rest,
        port: rest.port ? Number(rest.port) : undefined,
        subscribePort: rest.subscribePort ? Number(rest.subscribePort) : undefined,
        noOfChannel: rest.noOfChannel ? Number(rest.noOfChannel) : undefined,
        channels: (rest.channels || []).map(ch => ({
          port: ch.port ? Number(ch.port) : 0,
          channel: ch.channel ? Number(ch.channel) : 0,
        })),
      };
      return apiFetch<Turret>(ENDPOINTS.CREATE_TURRET, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["turrets"] });
      toast({
        title: "Turret added",
        description: `${data.turretName || data.name || "Turret"} has been created successfully.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to add turret",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  // Update turret mutation
  const updateTurretMutation = useMutation({
    mutationFn: ({ id, updatedFields }: { id: string; updatedFields: Partial<Turret> }) =>
      apiFetch<Turret>(`${ENDPOINTS.UPDATE_TURRET}/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          id,
          name: updatedFields.name,
          turretName: updatedFields.turretName,
          ip: updatedFields.ip,
          port: updatedFields.port,
          profileName: updatedFields.profileName,
          turretId: updatedFields.turretId,
          subscribePort: updatedFields.subscribePort,
          noOfChannel: updatedFields.noOfChannel,
          notificationIP: updatedFields.notificationIP,
          longitude: updatedFields.longitude,
          latitude: updatedFields.latitude,
          officeLocation: updatedFields.officeLocation,
          channels: updatedFields.channels,
        }),
      }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["turrets"] });
      toast({
        title: "Turret updated",
        description: `${data.turretName || data.name || "Turret"} has been updated successfully.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update turret",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  // Delete turret mutation
  const deleteTurretMutation = useMutation({
    mutationFn: (turretId: string) =>
      apiFetch(`${ENDPOINTS.DELETE_TURRET}/${turretId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["turrets"] });
      toast({
        title: "Turret deleted",
        description: "Turret has been deleted successfully.",
        variant: "destructive",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete turret",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  return {
    turrets,
    isLoading,
    error,
    refetch,
    addTurret: addTurretMutation.mutate,
    updateTurret: updateTurretMutation.mutate,
    deleteTurret: deleteTurretMutation.mutate,
    isAdding: addTurretMutation.isPending,
    isUpdating: updateTurretMutation.isPending,
    isDeleting: deleteTurretMutation.isPending,
  };
};
