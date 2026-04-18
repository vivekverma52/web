import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Users, Shield, Key, ListPlus, MapPin } from "lucide-react";
import { UserCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useBulkCreatePermissions } from "@/hooks/usePermissions";
import { useUsers } from "@/hooks/useUsers";
import { useRoles } from "@/hooks/useRoles";
import { usePermissions } from "@/hooks/usePermissions";
import { useLocations } from "@/hooks/useLocations";
import { useDebounce } from "@/hooks/useDebounce";
import { UserTable } from "@/components/users/UserTable";
import { CreateUserModal } from "@/components/users/CreateUserModal";
import { UpdateUserModal } from "@/components/users/UpdateUserModal";
import { LocationTable } from "@/components/locations/LocationTable";
import { CreateLocationModal } from "@/components/locations/CreateLocationModal";
import { UpdateLocationModal } from "@/components/locations/UpdateLocationModal";
import { RoleTable } from "@/components/roles/RoleTable";
import { CreateRoleModal } from "@/components/roles/CreateRoleModal";
import { UpdateRoleModal } from "@/components/roles/UpdateRoleModal";
import { PermissionTable } from "@/components/permissions/PermissionTable";
import { CreatePermissionModal } from "@/components/permissions/CreatePermissionModal";
import { UpdatePermissionModal } from "@/components/permissions/UpdatePermissionModal";
import type { User, Role, Permission } from "@/types/userManagement";
import type { LocationOption } from "@/hooks/useLocations";
import { FEATURE_FLAGS } from "@/config/featureFlags";

const FF = FEATURE_FLAGS.userManagement;

const UserManagement = () => {
  const { t: tc } = useTranslation("common");
  const { t: tu } = useTranslation("user");

  const [activeTab, setActiveTab] = useState("users");
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 300);

  // Modal states
  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [updateUserOpen, setUpdateUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [updateRoleOpen, setUpdateRoleOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);

  const [createPermissionOpen, setCreatePermissionOpen] = useState(false);
  const [updatePermissionOpen, setUpdatePermissionOpen] = useState(false);
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null);

  const [createLocationOpen, setCreateLocationOpen] = useState(false);
  const [updateLocationOpen, setUpdateLocationOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<LocationOption | null>(null);

  // Data hooks
  const { data: users = [], isLoading: usersLoading } = useUsers(debouncedSearch);
  const { data: roles = [], isLoading: rolesLoading } = useRoles(debouncedSearch);
  const { data: permissions = [], isLoading: permissionsLoading } = usePermissions(debouncedSearch);
  const { data: locations = [], isLoading: locationsLoading } = useLocations();

  const bulkCreate = useBulkCreatePermissions();
  const { toast } = useToast();

  const handleCreateAllPages = async () => {
    try {
      const result = await bulkCreate.mutateAsync();
      toast({
        title: "Pages created",
        description: `${result.created} created, ${result.skipped} already existed.`,
      });
    } catch {
      toast({ title: "Failed to create pages", variant: "destructive" });
    }
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setUpdateUserOpen(true);
  };

  const handleEditRole = (role: Role) => {
    setEditingRole(role);
    setUpdateRoleOpen(true);
  };

  const handleEditPermission = (permission: Permission) => {
    setEditingPermission(permission);
    setUpdatePermissionOpen(true);
  };

  const handleEditLocation = (location: LocationOption) => {
    setEditingLocation(location);
    setUpdateLocationOpen(true);
  };

  const getAddButtonConfig = () => {
    switch (activeTab) {
      case "users":
        return { label: tc("user:actions.create"), onClick: () => setCreateUserOpen(true) };
      case "roles":
        return { label: tc("role:actions.create"), onClick: () => setCreateRoleOpen(true) };
      case "permissions":
        return { label: tc("permission:actions.create"), onClick: () => setCreatePermissionOpen(true) };
      case "locations":
        return { label: "Add Location", onClick: () => setCreateLocationOpen(true) };
      default:
        return { label: tc("common:actions.add"), onClick: () => {} };
    }
  };

  const buttonConfig = getAddButtonConfig();

  return (
    <div className="p-6 space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <UserCircle2 className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-foreground tracking-wider">{tu("page.title")}</h1>
            <p className="text-sm text-muted-foreground">{tu("page.subtitle")}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground" />
          <Input
            placeholder={tc("common:table.searchPlaceholder")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8 h-7 text-xs"
          />
        </div>
        <div className="flex gap-2">
          {FF.permissions && activeTab === "permissions" && (
            <Button
              variant="outline"
              onClick={handleCreateAllPages}
              disabled={bulkCreate.isPending}
              className="shrink-0 h-7 text-xs"
            >
              <ListPlus className="h-3.5 w-3.5 mr-1.5" />
              {bulkCreate.isPending ? tc("permission:actions.creating") : tc("permission:actions.createAllPages")}
            </Button>
          )}
          <Button onClick={buttonConfig.onClick} className="shrink-0 h-7 text-xs">
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            {buttonConfig.label}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className={`grid w-full max-w-lg ${{ 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" }[[FF.users, FF.roles, FF.permissions, FF.locations].filter(Boolean).length as 1|2|3|4]}`}>
          {FF.users && (
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">{tc("user:tabs.users")}</span>
            </TabsTrigger>
          )}
          {FF.roles && (
            <TabsTrigger value="roles" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">{tc("user:tabs.roles")}</span>
            </TabsTrigger>
          )}
          {FF.permissions && (
            <TabsTrigger value="permissions" className="flex items-center gap-2">
              <Key className="h-4 w-4" />
              <span className="hidden sm:inline">{tc("user:tabs.permissions")}</span>
            </TabsTrigger>
          )}
          {FF.locations && (
            <TabsTrigger value="locations" className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span className="hidden sm:inline">Locations</span>
            </TabsTrigger>
          )}
        </TabsList>

        {FF.users && (
          <TabsContent value="users" className="mt-6">
            {usersLoading ? (
              <div className="text-center py-8 text-foreground">{tc("common:status.loading")}</div>
            ) : (
              <UserTable users={users} onEdit={handleEditUser} />
            )}
          </TabsContent>
        )}

        {FF.roles && (
          <TabsContent value="roles" className="mt-6">
            {rolesLoading ? (
              <div className="text-center py-8 text-foreground">{tc("common:status.loading")}</div>
            ) : (
              <RoleTable roles={roles} onEdit={handleEditRole} />
            )}
          </TabsContent>
        )}

        {FF.permissions && (
          <TabsContent value="permissions" className="mt-6">
            {permissionsLoading ? (
              <div className="text-center py-8 text-foreground">{tc("common:status.loading")}</div>
            ) : (
              <PermissionTable permissions={permissions} onEdit={handleEditPermission} />
            )}
          </TabsContent>
        )}

        {FF.locations && (
          <TabsContent value="locations" className="mt-6">
            {locationsLoading ? (
              <div className="text-center py-8 text-foreground">{tc("common:status.loading")}</div>
            ) : (
              <LocationTable locations={locations} onEdit={handleEditLocation} />
            )}
          </TabsContent>
        )}
      </Tabs>

      {FF.users && <CreateUserModal open={createUserOpen} onOpenChange={setCreateUserOpen} />}
      {FF.users && <UpdateUserModal open={updateUserOpen} onOpenChange={setUpdateUserOpen} user={editingUser} />}

      {FF.roles && <CreateRoleModal open={createRoleOpen} onOpenChange={setCreateRoleOpen} />}
      {FF.roles && <UpdateRoleModal open={updateRoleOpen} onOpenChange={setUpdateRoleOpen} role={editingRole} />}

      {FF.permissions && <CreatePermissionModal open={createPermissionOpen} onOpenChange={setCreatePermissionOpen} />}
      {FF.permissions && <UpdatePermissionModal open={updatePermissionOpen} onOpenChange={setUpdatePermissionOpen} permission={editingPermission} />}

      {FF.locations && <CreateLocationModal open={createLocationOpen} onOpenChange={setCreateLocationOpen} />}
      {FF.locations && <UpdateLocationModal open={updateLocationOpen} onOpenChange={setUpdateLocationOpen} location={editingLocation} />}
    </div>
  );
};

export default UserManagement;

