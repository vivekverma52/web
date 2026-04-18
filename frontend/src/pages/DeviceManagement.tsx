import { useState, useMemo } from "react";
import { Plus, Smartphone, Activity, Server, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDevices, type Device } from "@/hooks/useDevices";
import DeviceTable from "@/components/devices/DeviceTable";
import CreateDeviceModal from "@/components/devices/CreateDeviceModal";
import UpdateDeviceModal from "@/components/devices/UpdateDeviceModal";
import AnalyticsSkeleton from "@/components/skeletons/AnalyticsSkeleton";
import { PageStatsHeader } from "@/components/PageStatsHeader";
import { useTranslation } from "react-i18next";

const emptyDevice: Partial<Device> = {
  deviceIdentifier: "",
  displayNumber: "",
  phoneName: "",
};

const DeviceManagement = () => {
  const { devices, isLoading, addDevice, updateDevice, deleteDevice } = useDevices();
  const { t: tc } = useTranslation("common");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [newDevice, setNewDevice] = useState<Partial<Device>>(emptyDevice);
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);

  // Track when initial load completes (success or error)
  if (!isLoading && !hasInitiallyLoaded) {
    setHasInitiallyLoaded(true);
  }

  // Calculate stats
  const totalDevices = devices.length;
  const activeDevices = devices.filter((d) => d.isActive).length;
  const inactiveDevices = totalDevices - activeDevices;

  // Chart data - lighter colors with 60% opacity
  const statusChartData = useMemo(() => [
    { name: tc("common:status.active"), value: activeDevices, fill: "hsla(142, 76%, 45%, 0.6)" },
    { name: tc("common:status.inactive"), value: inactiveDevices, fill: "hsla(0, 84%, 55%, 0.5)" },
  ], [activeDevices, inactiveDevices, tc]);

  const deviceTypeChartData = useMemo(() => {
    // Group by phone name prefix or type
    const types: Record<string, number> = {};
    devices.forEach(d => {
      const type = d.phoneName?.split(' ')[0] || 'Unknown';
      types[type] = (types[type] || 0) + 1;
    });
    const colors = ["hsla(180, 100%, 45%, 0.6)", "hsla(142, 76%, 45%, 0.6)", "hsla(38, 92%, 55%, 0.6)", "hsla(0, 84%, 55%, 0.5)"];
    return Object.entries(types).slice(0, 4).map(([name, value], i) => ({
      name,
      value,
      fill: colors[i % colors.length],
    }));
  }, [devices]);

  // Stats for the header
  const stats = [
    { label: tc("common:labels.total"), value: totalDevices, icon: Server, color: "text-primary", bgColor: "bg-primary/10" },
    { label: tc("common:status.active"), value: activeDevices, icon: CheckCircle, color: "text-success", bgColor: "bg-success/10" },
    { label: tc("common:status.inactive"), value: inactiveDevices, icon: XCircle, color: "text-destructive", bgColor: "bg-destructive/10" },
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (editingDevice) {
      setEditingDevice({ ...editingDevice, [name]: value });
    } else {
      setNewDevice({ ...newDevice, [name]: value });
    }
  };

  const handleCreate = () => {
    addDevice(newDevice);
    setIsCreateModalOpen(false);
    setNewDevice(emptyDevice);
  };

  const handleUpdate = () => {
    if (editingDevice) {
      updateDevice({
        id: editingDevice.id,
        updatedFields: editingDevice,
      });
      setEditingDevice(null);
    }
  };

  const handleDelete = (id: string) => {
    deleteDevice(id);
  };

  const handleEdit = (device: Device) => {
    setEditingDevice(device);
  };

  if (isLoading && !hasInitiallyLoaded) {
    return <AnalyticsSkeleton />;
  }

  return (
    <div className="p-6 space-y-5">
      {/* Compact Stats Header */}
      <PageStatsHeader
        title={tc("device:page.title")}
        titleIcon={<Smartphone className="w-4 h-4 text-primary" />}
        chart1={{
          title: tc("device:page.chartStatus"),
          icon: <Activity className="w-3 h-3 text-primary" />,
          data: statusChartData,
        }}
        chart2={{
          title: tc("device:page.chartTypes"),
          icon: <Smartphone className="w-3 h-3 text-primary" />,
          data: deviceTypeChartData,
        }}
        stats={stats}
        controls={
          <Button
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            className="h-7 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-3 w-3 mr-1" />
            {tc("device:page.addDevice")}
          </Button>
        }
      />

      {/* Device Table */}
      <DeviceTable
        devices={devices}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Create Modal */}
      <CreateDeviceModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        deviceData={newDevice}
        handleChange={handleChange}
        handleSubmit={handleCreate}
      />

      {/* Update Modal */}
      {editingDevice && (
        <UpdateDeviceModal
          isOpen={!!editingDevice}
          onClose={() => setEditingDevice(null)}
          deviceData={editingDevice}
          handleChange={handleChange}
          handleSubmit={handleUpdate}
        />
      )}
    </div>
  );
};

export default DeviceManagement;

