import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Upload, Radio, Activity, Server, Layers, CheckCircle, XCircle, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import TurretTable from "@/components/analytics/TurretTable";
import CreateTurretModal from "@/components/analytics/CreateTurretModal";
import UpdateTurretModal from "@/components/analytics/UpdateTurretModal";
import UploadCSVModal from "@/components/analytics/UploadCSVModal";
import AnalyticsSkeleton from "@/components/skeletons/AnalyticsSkeleton";
import { PageStatsHeader } from "@/components/PageStatsHeader";
import { useTurrets, type Turret } from "@/hooks/useTurrets";
import { WS_BROKER_URL } from "@/lib/api";

interface LineData {
  turretName: string;
  lineNo: string;
  state: string | null;
  partyNo: string | null;
}

const emptyTurret: Partial<Turret> = {
  turretId: "",
  name: "",
  ip: "",
  port: "",
  notificationIP: "",
  subscribePort: "",
  profileName: "",
  noOfChannel: "",
  longitude: "",
  latitude: "",
  officeLocation: null,
  channels: [],
  isActive: false,
};

const Analytics = () => {
  const { t: tc } = useTranslation('common');
  const { turrets, isLoading, addTurret, updateTurret, deleteTurret, refetch } = useTurrets();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingTurret, setEditingTurret] = useState<Turret | null>(null);
  const [newTurret, setNewTurret] = useState<Partial<Turret>>(emptyTurret);
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);
  const [lineDataMap, setLineDataMap] = useState<Map<string, LineData>>(new Map());
  const [wsConnected, setWsConnected] = useState(false);
  const stompClientRef = useRef<any>(null);

  if (!isLoading && !hasInitiallyLoaded) {
    setHasInitiallyLoaded(true);
  }

  // WebSocket connection for live call state
  useEffect(() => {
    let isMounted = true;

    async function connect() {
      const { Client: StompClient } = await import("@stomp/stompjs");

      const client = new StompClient({
        brokerURL: WS_BROKER_URL,
        debug: () => {},
        reconnectDelay: 5000,
      });

      client.onConnect = () => {
        if (!isMounted) return;
        setWsConnected(true);

        client.subscribe("/topic/turret-events", (message) => {
          try {
            const data = JSON.parse(message.body);
            if (data.turretName && data.lineNo) {
              const key = `${data.turretName}-${data.lineNo}`;
              setLineDataMap((prev) => {
                const next = new Map(prev);
                next.set(key, {
                  turretName: data.turretName,
                  lineNo: data.lineNo,
                  state: data.state,
                  partyNo: data.partyNo,
                });
                return next;
              });
            }
          } catch {}
        });
      };

      client.onStompError = () => { if (isMounted) setWsConnected(false); };
      client.onWebSocketClose = () => { if (isMounted) setWsConnected(false); };

      client.activate();
      stompClientRef.current = client;
    }

    connect();

    return () => {
      isMounted = false;
      stompClientRef.current?.deactivate();
    };
  }, []);

  // Compute dominant call state per turret
  const turretCallStateMap = useMemo(() => {
    const map = new Map<string, string>();
    const lines = Array.from(lineDataMap.values());

    for (const turret of turrets) {
      const turretLines = lines.filter((l) => l.turretName === turret.turretName);
      // Priority: Ringing > Conversation > CommonHold > Idle
      let dominant = "Idle";
      if (turretLines.some((l) => l.state === "Ringing")) dominant = "Ringing";
      else if (turretLines.some((l) => l.state === "Conversation")) dominant = "Conversation";
      else if (turretLines.some((l) => l.state === "CommonHold")) dominant = "CommonHold";
      map.set(turret.turretName, dominant);
    }
    return map;
  }, [lineDataMap, turrets]);

  // Calculate stats
  const activeTurrets = turrets.filter(t => t.isActive).length;
  const inactiveTurrets = turrets.filter(t => !t.isActive).length;
  const totalChannels = turrets.reduce((acc, t) => acc + (Number(t.noOfChannel) || 0), 0);

  const statusChartData = useMemo(() => [
    { name: tc('common:status.active'), value: activeTurrets, fill: "hsla(142, 76%, 45%, 0.6)" },
    { name: tc('common:status.inactive'), value: inactiveTurrets, fill: "hsla(0, 84%, 55%, 0.5)" },
  ], [activeTurrets, inactiveTurrets, tc]);

  const channelChartData = useMemo(() => {
    const ranges = { "1-10": 0, "11-20": 0, "21-50": 0, "50+": 0 };
    turrets.forEach(t => {
      const channels = Number(t.noOfChannel) || 0;
      if (channels <= 10) ranges["1-10"]++;
      else if (channels <= 20) ranges["11-20"]++;
      else if (channels <= 50) ranges["21-50"]++;
      else ranges["50+"]++;
    });
    return [
      { name: "1-10", value: ranges["1-10"], fill: "hsla(180, 100%, 45%, 0.6)" },
      { name: "11-20", value: ranges["11-20"], fill: "hsla(142, 76%, 45%, 0.6)" },
      { name: "21-50", value: ranges["21-50"], fill: "hsla(38, 92%, 55%, 0.6)" },
      { name: "50+", value: ranges["50+"], fill: "hsla(0, 84%, 55%, 0.5)" },
    ];
  }, [turrets]);

  const stats = [
    { label: tc('common:labels.total'), value: turrets.length, icon: Server, color: "text-primary", bgColor: "bg-primary/10" },
    { label: tc('common:status.active'), value: activeTurrets, icon: CheckCircle, color: "text-success", bgColor: "bg-success/10" },
    { label: tc('common:status.inactive'), value: inactiveTurrets, icon: XCircle, color: "text-destructive", bgColor: "bg-destructive/10" },
    { label: tc('dashboard:stats.channels'), value: totalChannels, icon: Layers, color: "text-muted-foreground", bgColor: "bg-muted/50" },
  ];

  if (isLoading && !hasInitiallyLoaded) {
    return <AnalyticsSkeleton />;
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === "checkbox" ? checked : value;

    if (editingTurret) {
      setEditingTurret({ ...editingTurret, [name]: newValue });
    } else {
      setNewTurret({ ...newTurret, [name]: newValue });
    }
  };

  const handleCreate = () => {
    addTurret(newTurret);
    setNewTurret(emptyTurret);
    setIsCreateModalOpen(false);
  };

  const handleUpdate = () => {
    if (!editingTurret) return;
    updateTurret({ id: editingTurret.id, updatedFields: editingTurret });
    setEditingTurret(null);
  };

  const handleDelete = (id: string) => {
    deleteTurret(id);
  };

  const handleEdit = (turret: Turret) => {
    setEditingTurret({ ...turret });
  };

  const handleUploadSuccess = () => {
    refetch();
  };

  return (
    <div className="p-6 space-y-5">
      {/* Compact Stats Header */}
      <PageStatsHeader
        title={tc('turret:page.title')}
        titleIcon={<Radio className="w-4 h-4 text-primary" />}
        chart1={{
          title: tc('turret:page.chartStatus'),
          icon: <Activity className="w-3 h-3 text-primary" />,
          data: statusChartData,
        }}
        chart2={{
          title: tc('turret:page.chartChannels'),
          icon: <Layers className="w-3 h-3 text-primary" />,
          data: channelChartData,
        }}
        stats={stats}
        controls={
          <div className="flex items-center gap-2">
            {/* WebSocket status indicator */}
            <div className="flex items-center gap-1 px-2 py-1 rounded bg-secondary/50">
              {wsConnected
                ? <Wifi className="w-3 h-3 text-success" />
                : <WifiOff className="w-3 h-3 text-muted-foreground" />}
              <span className={`text-[10px] font-medium ${wsConnected ? "text-success" : "text-muted-foreground"}`}>
                {wsConnected ? "Live" : "Offline"}
              </span>
            </div>
            <Button
              size="sm"
              onClick={() => setIsCreateModalOpen(true)}
              className="h-7 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-3 w-3 mr-1" />
              {tc('turret:actions.create')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsUploadModalOpen(true)}
              className="h-7 text-xs border-success/50 text-success hover:bg-success/10"
            >
              <Upload className="h-3 w-3 mr-1" />
              {tc('turret:csv.title')}
            </Button>
          </div>
        }
      />

      {/* Turret Table */}
      <TurretTable
        turrets={turrets}
        onEdit={handleEdit}
        onDelete={handleDelete}
        callStateMap={turretCallStateMap}
      />

      {/* Modals */}
      <CreateTurretModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setNewTurret(emptyTurret);
        }}
        turretData={newTurret}
        handleChange={handleChange}
        handleSubmit={handleCreate}
        onTurretDataChange={setNewTurret}
      />

      {editingTurret && (
        <UpdateTurretModal
          isOpen={!!editingTurret}
          onClose={() => setEditingTurret(null)}
          turretData={editingTurret}
          handleChange={handleChange}
          handleSubmit={handleUpdate}
          onTurretDataChange={setEditingTurret}
        />
      )}

      <UploadCSVModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSuccess={handleUploadSuccess}
      />
    </div>
  );
};

export default Analytics;
