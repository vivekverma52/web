import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { useDeleteUser } from "@/hooks/useUsers";
import { useToast } from "@/hooks/use-toast";
import type { User } from "@/types/userManagement";

interface UserTableProps {
  users: User[];
  onEdit: (user: User) => void;
}

export const UserTable = ({ users = [], onEdit }: UserTableProps) => {
  const { toast } = useToast();
  const deleteUser = useDeleteUser();
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  // console.log("UserTable received users:", users); // Debug

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUser.mutateAsync(deleteTarget.id);
      toast({ title: "User deleted successfully" });
      setDeleteTarget(null);
    } catch (error) {
      toast({ 
        title: "Failed to delete user", 
        variant: "destructive",
        description: error instanceof Error ? error.message : "Unknown error"
      });
    }
  };

  // Add defensive check at the beginning
  if (!Array.isArray(users)) {
    return (
      <div className="text-center py-8 text-red-500">
        Error: Users data is not an array
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Username</TableHead>
              <TableHead>Name</TableHead>
              {/* <TableHead>Email</TableHead> */}
              <TableHead>Status</TableHead>
              <TableHead>Roles</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-foreground">
                  No users found
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => {
                // Add validation for each user
                if (!user || typeof user !== 'object') {
                  console.error("Invalid user data:", user);
                  return null;
                }
                
                return (
                  <TableRow key={user.id || Math.random().toString()}>
                    <TableCell className="font-medium">{user.username || "-"}</TableCell>
                    <TableCell>{user.name || "-"}</TableCell>
                    {/* <TableCell>{user.email || "-"}</TableCell> */}
                    <TableCell>
                      <Badge variant={user.active ? "default" : "secondary"}>
                        {user.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {user.roleName?.length > 0 ? (
                          user.roleName.map((name) => (
                            <Badge key={name} variant="outline" className="text-xs">
                              {name}
                            </Badge>
                          ))
                        ) : user.roles?.length > 0 ? (
                          user.roles.map((role) => (
                            <Badge key={role?.id} variant="outline" className="text-xs">
                              {role?.roleName || "Unnamed"}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-foreground text-sm">No roles</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onEdit(user)}
                          className="h-8 w-8"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(user)}
                          className="h-8 w-8 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete user "{deleteTarget?.username}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};