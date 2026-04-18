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
import { Pencil, Trash2, KeyRound } from "lucide-react";
import { useDeleteRole } from "@/hooks/useRoles";
import { useToast } from "@/hooks/use-toast";
import type { Role } from "@/types/userManagement";
import { ManageRolePermissionsModal } from "./ManageRolePermissionsModal";

interface RoleTableProps {
  roles: Role[];
  onEdit: (role: Role) => void;
}

export const RoleTable = ({ roles = [], onEdit }: RoleTableProps) => {
  const { t: tc } = useTranslation("common");
  const { toast } = useToast();
  const deleteRole = useDeleteRole();
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [permissionsRole, setPermissionsRole] = useState<Role | null>(null);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRole.mutateAsync(deleteTarget.id);
      toast({ title: "Role deleted successfully" });
      setDeleteTarget(null);
    } catch (error) {
      toast({ title: "Failed to delete role", variant: "destructive" });
    }
  };

  return (
    <>
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>{tc("role:table.columnName")}</TableHead>
              <TableHead className="w-[150px]">{tc("common:labels.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {roles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={2} className="text-center py-8 text-foreground">
                  {tc("role:table.noRoles")}
                </TableCell>
              </TableRow>
            ) : (
              roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="font-medium">{role.roleName}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setPermissionsRole(role)}
                        className="h-8 w-8"
                        title={tc("role:actions.managePermissions")}
                      >
                        <KeyRound className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(role)}
                        className="h-8 w-8"
                        title={tc("role:actions.edit")}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(role)}
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        title={tc("role:actions.delete")}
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

      {/* Manage Permissions Modal */}
      <ManageRolePermissionsModal
        open={!!permissionsRole}
        onOpenChange={(open) => !open && setPermissionsRole(null)}
        role={permissionsRole}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tc("role:modals.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {tc("role:modals.deleteConfirm", "Are you sure you want to delete this role?", { roleName: deleteTarget?.roleName || "" })}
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
