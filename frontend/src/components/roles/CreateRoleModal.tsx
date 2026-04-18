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
import { useCreateRole } from "@/hooks/useRoles";
import { useToast } from "@/hooks/use-toast";

const createRoleSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(50),
  // description: z.string().max(200).optional(),
});

type CreateRoleFormData = z.infer<typeof createRoleSchema>;

interface CreateRoleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateRoleModal = ({ open, onOpenChange }: CreateRoleModalProps) => {
  const { t: tc } = useTranslation("common");
  const { toast } = useToast();
  const createRole = useCreateRole();

  const form = useForm<CreateRoleFormData>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: {
      name: "",
      // description: "",
    },
  });

  const onSubmit = async (data: CreateRoleFormData) => {
    try {
      await createRole.mutateAsync({
        roleName: data.name,
      });
      toast({ title: "Role created successfully" });
      form.reset();
      onOpenChange(false);
    } catch (error) {
      toast({ title: "Failed to create role", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground font-display">{tc("role:modals.createTitle")}</DialogTitle>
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
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {tc("common:actions.cancel")}
              </Button>
              <Button type="submit" disabled={createRole.isPending}>
                {createRole.isPending ? tc("role:modals.creating") : tc("role:modals.createRole")}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
