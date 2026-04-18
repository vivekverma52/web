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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateUser } from "@/hooks/useUsers";
import { useAllRoles } from "@/hooks/useRoles";
import { useLocations } from "@/hooks/useLocations";
import { useToast } from "@/hooks/use-toast";
import type { Role } from "@/types/userManagement";

const createUserSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  username: z.string().min(3, "Username must be at least 3 characters").max(50),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  phoneNo: z.string().min(10, "Phone number must be at least 10 digits").max(15),
  gender: z.string().min(1, "Gender is required"),
  locationId: z.coerce.number().min(1, "Location ID is required"),
  roleIds: z.array(z.number()).min(1, "At least one role is required"),
});

type CreateUserFormData = z.infer<typeof createUserSchema>;

interface CreateUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateUserModal = ({ open, onOpenChange }: CreateUserModalProps) => {
  const { t: tc } = useTranslation("common");
  const { toast } = useToast();
  const createUser = useCreateUser();
  const { data: roles = [], isLoading } = useAllRoles();
  const { data: locations = [] } = useLocations();

  const form = useForm<CreateUserFormData>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      username: "",
      password: "",
      phoneNo: "",
      gender: "",
      locationId: undefined as unknown as number,
      roleIds: [],
    },
  });

  const onSubmit = async (data: CreateUserFormData) => {
    try {
      await createUser.mutateAsync({
        name: data.name,
        username: data.username,
        password: data.password,
        phoneNo: data.phoneNo,
        gender: data.gender,
        locationId: data.locationId,
        roleIds: data.roleIds,
      });
      toast({ title: "User created successfully" });
      form.reset();
      onOpenChange(false);
    } catch (error) {
      toast({ title: "Failed to create user", variant: "destructive" });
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{tc("user:modals.createTitle")}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("user:modals.fullNameLabel")}</FormLabel>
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
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("user:modals.passwordLabel")}</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder={tc("user:modals.passwordPlaceholder")} {...field} />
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
                  <FormLabel>{tc("user:modals.phoneLabel")}</FormLabel>
                  <FormControl>
                    <Input placeholder={tc("user:modals.phonePlaceholder")} {...field} />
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
                  <FormLabel>{tc("user:modals.genderLabel")}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                  <FormLabel>{tc("user:modals.locationIdLabel")}</FormLabel>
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
            <div className="space-y-2">
              <FormLabel>{tc("user:modals.assignRolesLabel")}</FormLabel>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto border rounded-lg p-3">
                {roles.map((role: Role) => (
                  <label
                    key={role.id}
                    className="flex items-center gap-2 cursor-pointer text-sm"
                  >
                    <Checkbox
                      checked={form.watch("roleIds").includes(role.id)}
                      onCheckedChange={(checked) => handleRoleToggle(role.id, !!checked)}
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
                disabled={createUser.isPending}
                className="w-full sm:w-auto"
              >
                {createUser.isPending ? tc("user:modals.creating") : tc("user:modals.createUser")}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
