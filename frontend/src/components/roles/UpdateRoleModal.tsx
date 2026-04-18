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
import { useUpdateRole } from "@/hooks/useRoles";
import { useToast } from "@/hooks/use-toast";
import type { Role } from "@/types/userManagement";
import { Loader2 } from "lucide-react";

const updateRoleSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(50),
  description: z.string().max(200).optional(),
});

type UpdateRoleFormData = z.infer<typeof updateRoleSchema>;

interface UpdateRoleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: Role | null;
}

export const UpdateRoleModal = ({ open, onOpenChange, role }: UpdateRoleModalProps) => {
  const { t: tc } = useTranslation("common");
  const { toast } = useToast();
  const updateRole = useUpdateRole();

  const form = useForm<UpdateRoleFormData>({
    resolver: zodResolver(updateRoleSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  useEffect(() => {
    if (role && open) {
      form.reset({
        name: role.roleName,
        description: "",
      });
    } else if (!open) {
      form.reset({
        name: "",
        description: "",
      });
    }
  }, [role, open, form]);

  const onSubmit = async (data: UpdateRoleFormData) => {
    if (!role) return;
    try {
      await updateRole.mutateAsync({
        id: role.id,
        name: data.name,
        permissionIds: [],
        description: data.description || "",
      });
      toast({ title: "Role updated successfully" });
      onOpenChange(false);
    } catch (error) {
      toast({ title: "Failed to update role", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground font-display">{tc("role:modals.editTitle")}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("role:modals.roleNameLabel")}</FormLabel>
                  <FormControl>
                    <Input placeholder={tc("role:modals.roleNamePlaceholder")} {...field} />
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
                  <FormLabel>{tc("role:modals.descriptionLabel")}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={tc("role:modals.descriptionPlaceholder")}
                      {...field}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={updateRole.isPending}
              >
                {tc("common:actions.cancel")}
              </Button>
              <Button type="submit" disabled={updateRole.isPending}>
                {updateRole.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {tc("role:modals.saving")}
                  </>
                ) : (
                  tc("role:modals.saveChanges")
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
