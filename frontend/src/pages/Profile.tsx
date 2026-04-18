import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { getUser } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  User, Phone, MapPin, Shield, Calendar, Activity,
  Radio, Wifi, WifiOff, Network, Globe, Building2, Hash,
  Signal, Server, CircleDot
} from "lucide-react";
import { useTranslation } from "react-i18next";

interface UserProfile {
  id: number;
  name: string | null;
  username: string;
  phoneNo: string | null;
  turretName: string | null;
  gender: string | null;
  locationId: number | null;
  createdOn: number[] | string | null;
  roleIds: number[] | null;
  roleName: string[];
  active: boolean;
}

interface TurretProfile {
  id: number;
  ip: string;
  turretName: string;
  notificationIp: string;
  port: number;
  profileName: string;
  subscribePort: number;
  turretId: string | null;
  noOfChannel: number;
  isActive: boolean;
  isDeleted: boolean;
  longitude: string;
  latitude: string;
  office_location: string | null;
}

const formatCreatedOn = (createdOn: number[] | string | null): string => {
  if (!createdOn) return "-";
  if (typeof createdOn === "string") return createdOn;
  if (Array.isArray(createdOn) && createdOn.length >= 3) {
    const [year, month, day, hour = 0, minute = 0] = createdOn;
    const date = new Date(year, month - 1, day, hour, minute);
    return date.toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return "-";
};

const Profile = () => {
  const { t: tc } = useTranslation("common");
  const authUser = getUser();

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ["profile", authUser?.username],
    queryFn: () => apiFetch<UserProfile>(`/users/username/${authUser?.username}`),
    enabled: !!authUser?.username,
  });

  const { data: turret, isLoading: turretLoading } = useQuery<TurretProfile>({
    queryKey: ["turretProfile", profile?.turretName],
    queryFn: () => apiFetch<TurretProfile>(`/turrets/turretName/${encodeURIComponent(profile!.turretName!)}`),
    enabled: !!profile?.turretName,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-muted-foreground text-sm">{tc("status.loading")}</span>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="flex flex-col items-center gap-3">
          <User className="w-12 h-12 text-muted-foreground/30" />
          <p className="text-destructive font-medium">{tc("user:profile.failedToLoad")}</p>
        </div>
      </div>
    );
  }

  const initials = (profile.name || profile.username)
    .split(" ")
    .map((n) => n.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Profile Banner Card */}
      <Card className="relative overflow-hidden border-border/40">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-primary/3 to-transparent pointer-events-none" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-3xl pointer-events-none" />
        <CardContent className="relative pt-8 pb-8 px-8">
          <div className="flex items-start gap-6">
            {/* Avatar */}
            <Avatar className="w-24 h-24 ring-4 ring-primary/20 ring-offset-2 ring-offset-background shadow-lg">
              <AvatarFallback className="bg-gradient-to-br from-primary to-primary/70 text-primary-foreground text-2xl font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>

            {/* User Info */}
            <div className="flex-1 min-w-0 space-y-3">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="font-display text-2xl font-bold text-foreground tracking-wide">
                  {profile.name || profile.username}
                </h1>
                <Badge
                  variant="outline"
                  className={
                    profile.active
                      ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30 font-medium"
                      : "bg-destructive/10 text-destructive border-destructive/30 font-medium"
                  }
                >
                  <CircleDot className="w-3 h-3 mr-1.5" />
                  {profile.active ? tc("status.active") : tc("status.inactive")}
                </Badge>
              </div>

              <p className="text-muted-foreground text-sm font-mono">@{profile.username}</p>

              {/* Roles */}
              <div className="flex flex-wrap gap-2 pt-1">
                {profile.roleName?.length > 0 ? (
                  profile.roleName.map((role) => (
                    <Badge
                      key={role}
                      variant="secondary"
                      className="px-3 py-1 text-xs font-medium bg-primary/10 text-primary border-0 hover:bg-primary/15"
                    >
                      <Shield className="w-3 h-3 mr-1.5" />
                      {role}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground italic">{tc("user:profile.noRolesAssigned")}</span>
                )}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="hidden md:flex items-center gap-6">
              <QuickStat
                label={tc("user:profile.assignedTurret")}
                value={profile.turretName || tc("labels.none")}
                icon={Radio}
                color={profile.turretName ? "text-primary" : "text-muted-foreground"}
              />
              <Separator orientation="vertical" className="h-12" />
              <QuickStat
                label={tc("labels.location")}
                value={profile.locationId?.toString() || "-"}
                icon={MapPin}
                color="text-blue-400"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Information Card */}
        <Card className="border-border/40 hover:border-border/60 transition-colors">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <User className="w-4.5 h-4.5 text-blue-500" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold text-foreground tracking-wide">
                  {tc("user:profile.personalInfo")}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">{tc("user:profile.personalInfoDesc")}</p>
              </div>
            </div>
          </CardHeader>
          <Separator className="mx-6 w-auto" />
          <CardContent className="pt-5 space-y-1">
            <InfoRow icon={User} label={tc("user:fields.name")} value={profile.name || "-"} />
            <InfoRow icon={User} label={tc("user:fields.gender")} value={profile.gender || "-"} />
            <InfoRow icon={Phone} label={tc("user:fields.phoneNumber")} value={profile.phoneNo || "-"} />
            <InfoRow icon={MapPin} label={tc("user:fields.locationId")} value={profile.locationId?.toString() || "-"} />
            <InfoRow icon={Radio} label={tc("user:profile.assignedTurret")} value={profile.turretName || tc("user:profile.noTurretAssigned")} />
            <InfoRow icon={Calendar} label={tc("user:profile.memberSince")} value={formatCreatedOn(profile.createdOn)} />
          </CardContent>
        </Card>

        {/* Assigned Turret Card */}
        <Card className="border-border/40 hover:border-border/60 transition-colors">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Server className="w-4.5 h-4.5 text-primary" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-foreground tracking-wide">
                    {tc("user:profile.turretDetails")}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">{tc("user:profile.turretDetailsDesc")}</p>
                </div>
              </div>
              {turret && (
                <Badge
                  variant="outline"
                  className={
                    turret.isActive
                      ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                      : "bg-red-500/10 text-red-400 border-red-500/30"
                  }
                >
                  {turret.isActive ? (
                    <><Wifi className="w-3 h-3 mr-1.5" />{tc("status.online")}</>
                  ) : (
                    <><WifiOff className="w-3 h-3 mr-1.5" />{tc("status.offline")}</>
                  )}
                </Badge>
              )}
            </div>
          </CardHeader>
          <Separator className="mx-6 w-auto" />
          <CardContent className="pt-5">
            {!profile.turretName ? (
              <EmptyTurretState message={tc("user:profile.noTurretAssigned")} contactMessage={tc("user:profile.contactAdmin")} />
            ) : turretLoading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                <span className="text-xs text-muted-foreground mt-3">{tc("user:profile.loadingTurret")}</span>
              </div>
            ) : turret ? (
              <div className="space-y-1">
                {/* Turret Name Header */}
                <div className="flex items-center gap-3 mb-4 p-3 rounded-lg bg-muted/30">
                  <Signal className="w-5 h-5 text-primary" />
                  <div>
                    <p className="font-display font-bold text-foreground">{turret.turretName}</p>
                    <p className="text-xs text-muted-foreground font-mono">{turret.profileName}</p>
                  </div>
                </div>

                <InfoRow icon={Network} label={tc("user:profile.ipAddress")} value={`${turret.ip}:${turret.port}`} />
                <InfoRow icon={Activity} label={tc("user:profile.notificationIp")} value={`${turret.notificationIp}:${turret.subscribePort}`} />
                <InfoRow icon={Hash} label={tc("user:profile.channels")} value={turret.noOfChannel?.toString() || "-"} />
                <InfoRow icon={Globe} label={tc("user:profile.coordinates")} value={`${turret.latitude || "-"}, ${turret.longitude || "-"}`} />
                <InfoRow icon={Building2} label={tc("user:profile.officeLocation")} value={turret.office_location || "-"} />
                {turret.turretId && (
                  <InfoRow icon={Hash} label={tc("user:profile.turretId")} value={turret.turretId} />
                )}
              </div>
            ) : (
              <EmptyTurretState message={tc("user:profile.turretUnavailable")} contactMessage={tc("user:profile.contactAdmin")} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

/* -- Sub-components ------------------------------------------------ */

const QuickStat = ({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  color: string;
}) => (
  <div className="flex flex-col items-center gap-1.5 min-w-[80px]">
    <Icon className={`w-5 h-5 ${color}`} />
    <span className="text-sm font-semibold text-foreground truncate max-w-[120px]">{value}</span>
    <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</span>
  </div>
);

const InfoRow = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) => (
  <div className="flex items-center justify-between py-2.5 px-1 rounded-md hover:bg-muted/20 transition-colors group">
    <div className="flex items-center gap-3 text-muted-foreground">
      <div className="w-7 h-7 rounded-md bg-muted/40 flex items-center justify-center group-hover:bg-muted/60 transition-colors">
        <Icon className="w-3.5 h-3.5" />
      </div>
      <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
    </div>
    <span className="text-sm font-medium text-foreground text-right max-w-[55%] truncate">
      {value}
    </span>
  </div>
);

const EmptyTurretState = ({
  message,
  contactMessage,
}: {
  message?: string;
  contactMessage?: string;
}) => (
  <div className="flex flex-col items-center justify-center py-12 text-center">
    <div className="w-16 h-16 rounded-full bg-muted/30 flex items-center justify-center mb-4">
      <WifiOff className="w-8 h-8 text-muted-foreground/30" />
    </div>
    <p className="text-sm text-muted-foreground font-medium">{message}</p>
    <p className="text-xs text-muted-foreground/60 mt-1">{contactMessage}</p>
  </div>
);

export default Profile;
