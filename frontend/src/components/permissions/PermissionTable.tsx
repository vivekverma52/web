import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Pencil, Trash2 } from "lucide-react";
import { useDeletePermission } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import type { Permission } from "@/types/userManagement";

interface PermissionTableProps {
  permissions: Permission[];
  onEdit: (permission: Permission) => void;
}

export const PermissionTable = ({ permissions, onEdit }: PermissionTableProps) => {
  const { t: tc } = useTranslation("common");
  const { toast } = useToast();
  const deletePermission = useDeletePermission();
  const [deleteTarget, setDeleteTarget] = useState<Permission | null>(null);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deletePermission.mutateAsync(deleteTarget.id);
      toast({ title: "Permission deleted successfully" });
      setDeleteTarget(null);
    } catch (error) {
      toast({ title: "Failed to delete permission", variant: "destructive" });
    }
  };

  return (
    <>
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>{tc("permission:table.columnName")}</TableHead>
              <TableHead>{tc("permission:table.columnDescription")}</TableHead>
              <TableHead className="w-[100px]">{tc("common:labels.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {permissions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-8 text-foreground">
                  {tc("permission:table.noPermissions")}
                </TableCell>
              </TableRow>
            ) : (
              permissions.map((permission) => (
                <TableRow key={permission.id}>
                  <TableCell className="font-medium">{permission.permissionName}</TableCell>
                  <TableCell className="text-foreground max-w-[300px] truncate">
                    {permission.description || "-"}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(permission)}
                        className="h-8 w-8"
                        title={tc("permission:actions.edit")}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(permission)}
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        title={tc("permission:actions.delete")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tc("permission:modals.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {tc("permission:modals.deleteConfirm", "Are you sure you want to delete this permission?", { name: deleteTarget?.permissionName || "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tc("common:actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {tc("common:actions.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
