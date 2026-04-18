import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useUpdatePermission } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import type { Permission } from "@/types/userManagement";

const updatePermissionSchema = z.object({
  permissionName: z.string().min(2, "Permission name must be at least 2 characters").max(50),
  description: z.string().max(200).optional(),
});

type UpdatePermissionFormData = z.infer<typeof updatePermissionSchema>;

interface UpdatePermissionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  permission: Permission | null;
}

export const UpdatePermissionModal = ({ open, onOpenChange, permission }: UpdatePermissionModalProps) => {
  const { t: tc } = useTranslation("common");
  const { toast } = useToast();
  const updatePermission = useUpdatePermission();

  const form = useForm<UpdatePermissionFormData>({
    resolver: zodResolver(updatePermissionSchema),
    defaultValues: {
      permissionName: "",
      description: "",
    },
  });

  useEffect(() => {
    if (permission) {
      form.reset({
        permissionName: permission.permissionName,
        description: permission.description || "",
      });
    }
  }, [permission, form]);

  const onSubmit = async (data: UpdatePermissionFormData) => {
    if (!permission) return;
    try {
      await updatePermission.mutateAsync({
        id: permission.id,
        permissionName: data.permissionName,
        description: data.description || "",
      });
      toast({ title: "Permission updated successfully" });
      onOpenChange(false);
    } catch (error) {
      toast({ title: "Failed to update permission", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground font-display">{tc("permission:modals.editTitle")}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="permissionName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("permission:modals.permissionNameLabel")}</FormLabel>
                  <FormControl>
                    <Input placeholder={tc("permission:modals.permissionNamePlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("permission:modals.descriptionLabel")}</FormLabel>
                  <FormControl>
                    <Textarea placeholder={tc("permission:modals.descriptionPlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {tc("actions.cancel")}
              </Button>
              <Button type="submit" disabled={updatePermission.isPending}>
                {updatePermission.isPending ? tc("permission:modals.saving") : tc("permission:modals.saveChanges")}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
