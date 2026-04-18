import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { usePermissions } from "@/hooks/usePermissions";
import { useRolePermissions, useBatchAddPermissionsToRole } from "@/hooks/useRolePermissions";
import { useToast } from "@/hooks/use-toast";
import type { Role, Permission } from "@/types/userManagement";
import { AVAILABLE_PAGES } from "@/types/userManagement";
import { Loader2 } from "lucide-react";

interface ManageRolePermissionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: Role | null;
}

const getPageName = (permissionName: string) => {
  const page = AVAILABLE_PAGES.find((p) => p.url === permissionName);
  return page?.name || null;
};

export const ManageRolePermissionsModal = ({
  open,
  onOpenChange,
  role,
}: ManageRolePermissionsModalProps) => {
  const { t: tc } = useTranslation("common");
  const { toast } = useToast();
  const { data: allPermissions = [] } = usePermissions();
  const { data: rolePermsData, isLoading: loadingRolePerms } = useRolePermissions(
    role?.roleName || ""
  );
  const batchAdd = useBatchAddPermissionsToRole();

  const [selected, setSelected] = useState<string[]>([]);

  // Sync selected state when role permissions load
  useEffect(() => {
    if (open && rolePermsData?.permissions) {
      setSelected(rolePermsData.permissions);
    } else if (!open) {
      setSelected([]);
    }
  }, [open, rolePermsData]);

  const handleToggle = (permissionName: string, checked: boolean) => {
    if (checked) {
      setSelected((prev) => [...prev, permissionName]);
    } else {
      setSelected((prev) => prev.filter((p) => p !== permissionName));
    }
  };

  const handleSelectAll = () => {
    setSelected(allPermissions.map((p) => p.permissionName));
  };

  const handleDeselectAll = () => {
    setSelected([]);
  };

  const handleSave = async () => {
    if (!role) return;
    try {
      await batchAdd.mutateAsync({
        roleName: role.roleName,
        permissions: selected,
      });
      toast({
        title: "Permissions updated",
        description: `${selected.length} permissions assigned to ${role.roleName}.`,
      });
      onOpenChange(false);
    } catch {
      toast({ title: "Failed to update permissions", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] bg-card border-border max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-foreground font-display">
            {tc("role:modals.managePermissionsTitle", "Manage Permissions for {{roleName}}", { roleName: role?.roleName || "" })}
          </DialogTitle>
        </DialogHeader>

        <div className="flex gap-2 mb-2">
          <Button variant="outline" size="sm" onClick={handleSelectAll} className="text-xs h-7">
            {tc("role:modals.selectAll")}
          </Button>
          <Button variant="outline" size="sm" onClick={handleDeselectAll} className="text-xs h-7">
            {tc("role:modals.deselectAll")}
          </Button>
          <Badge variant="secondary" className="ml-auto text-xs">
            {tc("role:modals.selectedCount", "{{selected}} / {{total}} selected", { selected: selected.length, total: allPermissions.length })}
          </Badge>
        </div>

        {loadingRolePerms ? (
          <div className="text-center py-8 text-muted-foreground">{tc("common:status.loading")}</div>
        ) : (
          <div className="grid gap-1 max-h-[50vh] overflow-y-auto border border-border rounded-lg p-3">
            {allPermissions.map((permission: Permission) => {
              const pageName = getPageName(permission.permissionName);
              return (
                <label
                  key={permission.id}
                  className="flex items-center gap-3 cursor-pointer text-sm hover:bg-muted/50 p-2.5 rounded"
                >
                  <Checkbox
                    checked={selected.includes(permission.permissionName)}
                    onCheckedChange={(checked) =>
                      handleToggle(permission.permissionName, !!checked)
                    }
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">
                      {pageName || permission.permissionName}
                    </div>
                    <div className="text-muted-foreground text-xs truncate">
                      {permission.permissionName}
                      {permission.description ? ` — ${permission.description}` : ""}
                    </div>
                  </div>
                </label>
              );
            })}
            {allPermissions.length === 0 && (
              <span className="text-muted-foreground text-sm py-4 text-center block">
                {tc("role:modals.noPermissionsAvailable")}
              </span>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {tc("common:actions.cancel")}
          </Button>
          <Button onClick={handleSave} disabled={batchAdd.isPending}>
            {batchAdd.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {tc("role:modals.saving")}
              </>
            ) : (
              tc("role:modals.savePermissions")
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
