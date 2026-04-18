import { useState } from "react";
import { Plus, Network, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHostConfigs, type HostConfig } from "@/hooks/useHostConfigs";
import HostConfigTable from "@/components/hostConfig/HostConfigTable";
import CreateHostConfigModal from "@/components/hostConfig/CreateHostConfigModal";
import UpdateHostConfigModal from "@/components/hostConfig/UpdateHostConfigModal";
import AnalyticsSkeleton from "@/components/skeletons/AnalyticsSkeleton";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

const emptyConfig: Partial<HostConfig> = {
  hostName: "",
  ipAddress: "",
};

const HostConfigManagement = () => {
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const { hostConfigs, totalItems, isLoading, addHostConfig, updateHostConfig, deleteHostConfig, getByIp } = useHostConfigs(currentPage, pageSize);
  const { toast } = useToast();
  const { t } = useTranslation("hostConfig");
  const { t: tc } = useTranslation("common");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<HostConfig | null>(null);
  const [newConfig, setNewConfig] = useState<Partial<HostConfig>>(emptyConfig);
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);

  if (!isLoading && !hasInitiallyLoaded) {
    setHasInitiallyLoaded(true);
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (editingConfig) {
      setEditingConfig({ ...editingConfig, [name]: value });
    } else {
      setNewConfig({ ...newConfig, [name]: value });
    }
  };

  const handleCreate = () => {
    addHostConfig(newConfig);
    setIsCreateModalOpen(false);
    setNewConfig(emptyConfig);
  };

  const handleUpdate = () => {
    if (editingConfig) {
      updateHostConfig({
        id: editingConfig.id,
        updatedFields: editingConfig,
      });
      setEditingConfig(null);
    }
  };

  const handleDelete = (id: string) => {
    deleteHostConfig(id);
  };

  const handleEdit = (config: HostConfig) => {
    setEditingConfig(config);
  };

  const handleSearchByIp = async (ip: string) => {
    try {
      const result = await getByIp(ip);
      if (result) {
        toast({
          title: t('messages.hostFound'),
          description: t('messages.hostFoundDesc', { name: result.hostName, ip: result.ipAddress }),
        });
      }
    } catch {
      toast({
        title: t('messages.hostNotFound'),
        description: t('messages.hostNotFoundDesc', { ip }),
        variant: "destructive",
      });
    }
  };

  if (isLoading && !hasInitiallyLoaded) {
    return <AnalyticsSkeleton />;
  }

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Network className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-foreground tracking-wider">{t("page.title")}</h1>
            <p className="text-sm text-muted-foreground">
              {t("page.subtitle")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary/50 border border-border/30">
            <Server className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">{hostConfigs.length}</span>
            <span className="text-xs text-muted-foreground">{t("page.totalHosts")}</span>
          </div>
          <Button
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            className="h-8 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-3 w-3 mr-1" />
            {t("page.addHost")}
          </Button>
        </div>
      </div>

      {/* Host Config Table */}
      <HostConfigTable
        hostConfigs={hostConfigs}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onSearchByIp={handleSearchByIp}
        totalItems={totalItems}
        currentPage={currentPage}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(0); }}
      />

      {/* Create Modal */}
      <CreateHostConfigModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        configData={newConfig}
        handleChange={handleChange}
        handleSubmit={handleCreate}
      />

      {/* Update Modal */}
      {editingConfig && (
        <UpdateHostConfigModal
          isOpen={!!editingConfig}
          onClose={() => setEditingConfig(null)}
          configData={editingConfig}
          handleChange={handleChange}
          handleSubmit={handleUpdate}
        />
      )}
    </div>
  );
};

export default HostConfigManagement;
