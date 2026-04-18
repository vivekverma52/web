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
import { useCreatePermission } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";

const createPermissionSchema = z.object({
  permissionName: z.string().min(2, "Permission name must be at least 2 characters").max(50),
  description: z.string().max(200).optional(),
});

type CreatePermissionFormData = z.infer<typeof createPermissionSchema>;

interface CreatePermissionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreatePermissionModal = ({ open, onOpenChange }: CreatePermissionModalProps) => {
  const { t: tc } = useTranslation("common");
  const { toast } = useToast();
  const createPermission = useCreatePermission();

  const form = useForm<CreatePermissionFormData>({
    resolver: zodResolver(createPermissionSchema),
    defaultValues: {
      permissionName: "",
      description: "",
    },
  });

  const onSubmit = async (data: CreatePermissionFormData) => {
    try {
      await createPermission.mutateAsync({
        permissionName: data.permissionName,
        description: data.description || "",
      });
      toast({ title: "Permission created successfully" });
      form.reset();
      onOpenChange(false);
    } catch (error) {
      toast({ title: "Failed to create permission", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground font-display">{tc("permission:modals.createTitle")}</DialogTitle>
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
                {tc("common:actions.cancel")}
              </Button>
              <Button type="submit" disabled={createPermission.isPending}>
                {createPermission.isPending ? tc("permission:actions.creating") : tc("permission:modals.createTitle")}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
