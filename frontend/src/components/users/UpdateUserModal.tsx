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
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUpdateUser } from "@/hooks/useUsers";
import { useAllRoles } from "@/hooks/useRoles";
import { useLocations } from "@/hooks/useLocations";
import { useToast } from "@/hooks/use-toast";
import type { User, Role } from "@/types/userManagement";

const updateUserSchema = z.object({
  name: z.string().max(100).optional(),
  username: z.string().min(3, "Username must be at least 3 characters").max(50),
  // password: z.string().max(100).optional().or(z.literal("")),
  phoneNo: z.string().max(15).optional(),
  turretName: z.string().max(100).optional(),
  gender: z.string().optional(),
  locationId: z.coerce.number().optional(),
  active: z.boolean().optional(),
  roleIds: z.array(z.number()),
});

type UpdateUserFormData = z.infer<typeof updateUserSchema>;

interface UpdateUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
}

export const UpdateUserModal = ({ open, onOpenChange, user }: UpdateUserModalProps) => {
  const { t: tc } = useTranslation("common");
  const { toast } = useToast();
  const updateUser = useUpdateUser();
  const { data: roles = [] } = useAllRoles();
  const { data: locations = [] } = useLocations();

  const form = useForm<UpdateUserFormData>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      name: "",
      username: "",
      phoneNo: "",
      turretName: "",
      gender: "",
      locationId: undefined as unknown as number,
      active: true,
      roleIds: [],
    },
  });

  useEffect(() => {
    if (user) {
      // Match roleName strings from API against fetched roles to get role IDs
      let resolvedRoleIds: number[] = [];
      if (user.roleIds?.length) {
        resolvedRoleIds = user.roleIds;
      } else if (user.roleName?.length && roles.length) {
        resolvedRoleIds = roles
          .filter((r: Role) => user.roleName.includes(r.roleName))
          .map((r: Role) => Number(r.id));
      } else if (user.roles?.length) {
        resolvedRoleIds = user.roles.map((r) => Number(r.id));
      }

      form.reset({
        name: user.name || "",
        username: user.username,
        phoneNo: user.phoneNo || "",
        turretName: user.turretName || "",
        gender: user.gender || "",
        locationId: user.locationId || undefined,
        active: user.active ?? true,
        roleIds: resolvedRoleIds,
      });
    }
  }, [user, form, roles]);

  const onSubmit = async (data: UpdateUserFormData) => {
    if (!user) return;
    try {
      await updateUser.mutateAsync({
        id: user.id,
        username: user.username,
        roleIds: data.roleIds,
        name: data.name || undefined,
        phoneNo: data.phoneNo || undefined,
        turretName: data.turretName || undefined,
        gender: data.gender || undefined,
        locationId: data.locationId || undefined,
        active: data.active,
      });
      toast({ title: "User updated successfully" });
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Failed to update user",
        variant: "destructive",
        description: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  const handleRoleToggle = (roleId: number, checked: boolean) => {
    const current = form.getValues("roleIds");
    if (checked) {
      form.setValue("roleIds", [...current, roleId]);
    } else {
      form.setValue("roleIds", current.filter((id) => id !== roleId));
    }
  };

  if (!user && open) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-[95vw] sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{tc("user:modals.editTitle")}</DialogTitle>
          </DialogHeader>
          <div className="py-8 text-center text-red-500">
            {tc("user:modals.noUserSelected")}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{tc("user:modals.editTitleWithName", "Edit User: {{username}}", { username: user?.username || "" })}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("user:modals.fullNameOptionalLabel")}</FormLabel>
                  <FormControl>
                    <Input placeholder={tc("user:modals.fullNamePlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="username"
              disabled
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("user:modals.usernameLabelRequired")}</FormLabel>
                  <FormControl>
                    <Input placeholder={tc("user:modals.usernamePlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phoneNo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("user:modals.phoneOptionalLabel")}</FormLabel>
                  <FormControl>
                    <Input placeholder={tc("user:modals.phonePlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="turretName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Turret Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Trader-01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("user:modals.genderOptionalLabel")}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={tc("user:modals.genderPlaceholder")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Male">{tc("user:fields.genderMale")}</SelectItem>
                      <SelectItem value="Female">{tc("user:fields.genderFemale")}</SelectItem>
                      <SelectItem value="Other">{tc("user:fields.genderOther")}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="locationId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("user:modals.locationIdOptionalLabel")}</FormLabel>
                  <Select
                    onValueChange={(val) => field.onChange(Number(val))}
                    value={field.value ? String(field.value) : ""}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={tc("user:modals.locationIdPlaceholder")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {locations.map((loc) => (
                        <SelectItem key={loc.id} value={String(loc.id)}>
                          {loc.cityName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="active"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-3">
                  <FormLabel className="mb-0">Active</FormLabel>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />
            <div className="space-y-2">
              <FormLabel>{tc("user:modals.assignRolesOptionalLabel")}</FormLabel>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto border rounded-lg p-3">
                {roles.map((role: Role) => (
                  <label
                    key={role.id}
                    className="flex items-center gap-2 cursor-pointer text-sm"
                  >
                    <Checkbox
                      checked={form.watch("roleIds").includes(Number(role.id))}
                      onCheckedChange={(checked) => handleRoleToggle(Number(role.id), !!checked)}
                    />
                    <span className="truncate">{role.roleName}</span>
                  </label>
                ))}
                {roles.length === 0 && (
                  <span className="text-muted-foreground text-sm col-span-2">
                    {tc("user:modals.noRolesAvailable")}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="w-full sm:w-auto"
              >
                {tc("common:actions.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={updateUser.isPending}
                className="w-full sm:w-auto"
              >
                {updateUser.isPending ? tc("user:modals.saving") : tc("user:modals.saveChanges")}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
