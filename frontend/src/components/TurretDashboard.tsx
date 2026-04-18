import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Wifi, WifiOff, Activity, Bell, Radio, Phone, PhoneCall, PhoneOff, Clock, Volume2, VolumeX, LayoutGrid, Table as TableIcon, AlertTriangle, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, WS_BROKER_URL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CallStatsChart } from "@/components/CallStatsChart";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";

type CallDirection = "INCOMING" | "OUTGOING";
interface ActiveTurret {
  id?: number;
  turretName: string;
  ip?: string;
  notificationIp?: string;
  port?: number;
  profileName?: string;
  subscribePort?: number;
  noOfChannel?: number;
  isActive?: boolean;
  callDirection?: CallDirection;
}

interface LineData {
  turretName: string;
  lineNo: string;
  partyNo: string | null;
  deviceName: string | null;
  callId: string | null;
  state: string | null;
  timestamp: string | null;
  conversationCount: number;
  callDirection?: CallDirection;
}

interface WebSocketData {
  turretName: string | null;
  partyNo: string | null;
  lineNo: string | null;
  deviceName: string | null;
  callId: string | null;
  state: string | null;
  timestamp: string | null;
  conversationCount: number;
  callDirection?: CallDirection;
}

interface TurretConnectionEvent {
  type: string;
  action: string;
  turretName: string;
  ipAddress: string;
  port: number;
  notificationIp: string;
  notificationPort: number;
  status: string;
  reason: string;
  message: string;
  turretId: string;
  profileName: string;
  noOfChannel: number;
  longitude: string;
  latitude: string;
  officeLocation: string;
  isActive: boolean;
  isDeleted: boolean;
  timestamp: string;
  eventTimestamp: number;
}

interface DisconnectDetails {
  show: boolean;
  turretName: string | null;
  message: string | null;
  reason: string | null;
  ipAddress: string | null;
  port: number | null;
  profileName: string | null;
  officeLocation: string | null;
  timestamp: string | null;
}

// Group lines by turret name
interface TurretWithLines {
  turret: ActiveTurret;
  lines: LineData[];
}

function TurretDashboard() {
  const { t: tc } = useTranslation("common");
  const [turrets, setTurrets] = useState<ActiveTurret[]>([]);
  const [lineDataMap, setLineDataMap] = useState<Map<string, LineData>>(new Map());
  const [connected, setConnected] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [disconnectWarning, setDisconnectWarning] = useState<{ show: boolean; message: string | null }>({ show: false, message: null });
  const [disconnectDetails, setDisconnectDetails] = useState<DisconnectDetails>({
    show: false, turretName: null, message: null, reason: null,
    ipAddress: null, port: null, profileName: null, officeLocation: null, timestamp: null,
  });
  const stompClientRef = useRef(null);
  const notificationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hooterAudioRef = useRef<HTMLAudioElement | null>(null);
  const isMutedRef = useRef(false); // Ref to track muted state for WebSocket callbacks
  const ringingLinesRef = useRef<Set<string>>(new Set()); // Track which line numbers are ringing globally
  const conversationLinesRef = useRef<Set<string>>(new Set()); // Track line numbers in conversation globally

  // Fetch active turrets from API
  const { data: activeTurrets, isLoading } = useQuery({
    queryKey: ["activeTurrets"],
    queryFn: () => apiFetch<ActiveTurret[]>("/turrets/active"),
    refetchOnWindowFocus: false,
  });

  // Initialize audio elements
  useEffect(() => {
    audioRef.current = new Audio("/myapp/notification.mp3");
    audioRef.current.loop = true;
    hooterAudioRef.current = new Audio("/myapp/hooter.mp3");
    hooterAudioRef.current.loop = true;
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (hooterAudioRef.current) {
        hooterAudioRef.current.pause();
        hooterAudioRef.current = null;
      }
    };
  }, []);

  // Initialize turrets from API data
  useEffect(() => {
    if (activeTurrets) {
      setTurrets(activeTurrets);
    }
  }, [activeTurrets]);


  // Play/stop ringing audio
  const updateRingingAudio = useCallback(() => {
    if (!audioRef.current) return;

    if (ringingLinesRef.current.size > 0 && !isMuted) {
      audioRef.current.play().catch(console.error);
    } else {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [isMuted]);

  // Handle mute toggle
  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      const newMuted = !prev;
      isMutedRef.current = newMuted;
      if (newMuted && audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } else if (!newMuted && ringingLinesRef.current.size > 0 && audioRef.current) {
        audioRef.current.play().catch(console.error);
      }
      // Also stop hooter if muting
      if (newMuted && hooterAudioRef.current) {
        hooterAudioRef.current.pause();
        hooterAudioRef.current.currentTime = 0;
      }
      return newMuted;
    });
  }, []);

  // Dismiss disconnect warning and stop hooter
  const dismissDisconnectWarning = useCallback(() => {
    setDisconnectWarning({ show: false, message: null });
    if (hooterAudioRef.current) {
      hooterAudioRef.current.pause();
      hooterAudioRef.current.currentTime = 0;
    }
  }, []);

  // Dismiss turret disconnect details dialog and stop hooter
  const dismissDisconnectDetails = useCallback(() => {
    setDisconnectDetails({
      show: false, turretName: null, message: null, reason: null,
      ipAddress: null, port: null, profileName: null, officeLocation: null, timestamp: null,
    });
    if (hooterAudioRef.current) {
      hooterAudioRef.current.pause();
      hooterAudioRef.current.currentTime = 0;
    }
  }, []);

  // Safety net: stop hooter whenever either dialog closes
  useEffect(() => {
    if (!disconnectDetails.show && !disconnectWarning.show && hooterAudioRef.current) {
      hooterAudioRef.current.pause();
      hooterAudioRef.current.currentTime = 0;
    }
  }, [disconnectDetails.show, disconnectWarning.show]);

  // WebSocket connection
  useEffect(() => {
    let stompClient;
    let isMounted = true;

    async function connect() {
      const { Client: StompClient } = await import("@stomp/stompjs");

      stompClient = new StompClient({
        brokerURL: WS_BROKER_URL,
        debug: () => { },
        reconnectDelay: 5000,
      });

      stompClient.onConnect = () => {
        if (!isMounted) return;
        setConnected(true);

        stompClient.subscribe("/topic/turret-events", (message) => {
          try {
            const wsData: WebSocketData = JSON.parse(message.body);

            if (wsData.turretName && wsData.lineNo) {
              const lineKey = `${wsData.turretName}-${wsData.lineNo}`;
              const previousState = lineDataMap.get(lineKey)?.state;

              // Update line data
              setLineDataMap(prev => {
                const newMap = new Map(prev);
                newMap.set(lineKey, {
                  turretName: wsData.turretName!,
                  lineNo: wsData.lineNo!,
                  partyNo: wsData.partyNo,
                  deviceName: wsData.deviceName,
                  callId: wsData.callId,
                  state: wsData.state,
                  timestamp: wsData.timestamp,
                  conversationCount: wsData.conversationCount,
                  callDirection: wsData.callDirection,
                });
                return newMap;
              });

              const lineNo = wsData.lineNo!;

              // Handle state changes at LINE LEVEL (not turret level)
              if (wsData.state === "Ringing" &&
                wsData.callDirection === "INCOMING"
              ) {
                // When a call rings on a line, mark that LINE as ringing globally
                // Only if this line is not already in conversation/hold somewhere
                const lineInConversation = conversationLinesRef.current.has(lineNo);
                if (!lineInConversation && !ringingLinesRef.current.has(lineNo)) {
                  ringingLinesRef.current.add(lineNo);
                  updateRingingAudio();
                }
              } else if (wsData.state === "Conversation" || wsData.state === "CommonHold") {
                // When any turret picks up or holds a line, stop ringing for that line globally
                ringingLinesRef.current.delete(lineNo);
                conversationLinesRef.current.add(lineNo);
                updateRingingAudio();
              } else if (wsData.state === "Idle") {
                // Remove line from global conversation and ringing tracking
                conversationLinesRef.current.delete(lineNo);
                ringingLinesRef.current.delete(lineNo);
                updateRingingAudio();
              }
            }

            setShowNotification(true);
            if (notificationTimeoutRef.current) {
              clearTimeout(notificationTimeoutRef.current);
            }
            notificationTimeoutRef.current = setTimeout(() => {
              setShowNotification(false);
            }, 2000);
          } catch (e) {
            console.error("Failed to parse WebSocket message:", e);
          }
        });

        // Subscribe to disconnect warning topic
        stompClient.subscribe("/topic/disconnect-warning", (message) => {
          try {
            const warningData = JSON.parse(message.body);
            const warningMessage = warningData.message || warningData.warning || tc("dashboard:alerts.disconnectWarningDesc");

            setDisconnectWarning({ show: true, message: warningMessage });

            // Start hooter alarm
            if (hooterAudioRef.current && !isMutedRef.current) {
              hooterAudioRef.current.play().catch(console.error);
            }
          } catch (e) {
            // If parsing fails, still show warning with default message
            setDisconnectWarning({ show: true, message: tc("dashboard:alerts.disconnectWarningDesc") });
            if (hooterAudioRef.current && !isMutedRef.current) {
              hooterAudioRef.current.play().catch(console.error);
            }
          }
        });

        // Subscribe to turret connection events
        stompClient.subscribe("/queue/turret-connections", (message) => {
          try {
            const event: TurretConnectionEvent = JSON.parse(message.body);

            if (event.action === "CONNECTED" && event.isActive) {
              // Add turret to active dashboard (avoid duplicates)
              setTurrets(prev => {
                const exists = prev.some(t => t.turretName === event.turretName);
                if (exists) return prev;
                return [...prev, {
                  turretName: event.turretName,
                  ip: event.ipAddress,
                  notificationIp: event.notificationIp,
                  port: event.port,
                  profileName: event.profileName,
                  noOfChannel: event.noOfChannel,
                  isActive: true,
                }];
              });

              toast({
                title: tc("dashboard:realtime.turretConnected"),
                description: tc("dashboard:realtime.turretConnectedDesc", "{{name}} is now online.", { name: event.turretName }),
              });
            } else if (event.action === "DISCONNECTED" && !event.isActive) {
              // Remove turret from active dashboard
              setTurrets(prev => prev.filter(t => t.turretName !== event.turretName));

              // Clear line data for this turret
              setLineDataMap(prev => {
                const newMap = new Map(prev);
                for (const [key] of newMap) {
                  if (key.startsWith(`${event.turretName}-`)) {
                    newMap.delete(key);
                  }
                }
                return newMap;
              });

              // Show disconnect details dialog
              setDisconnectDetails({
                show: true,
                turretName: event.turretName,
                message: event.message,
                reason: event.reason,
                ipAddress: event.ipAddress,
                port: event.port,
                profileName: event.profileName,
                officeLocation: event.officeLocation,
                timestamp: event.timestamp,
              });

              // Play hooter alarm for 5 seconds
              if (hooterAudioRef.current && !isMutedRef.current) {
                hooterAudioRef.current.play().catch(console.error);
                setTimeout(() => {
                  if (hooterAudioRef.current) {
                    hooterAudioRef.current.pause();
                    hooterAudioRef.current.currentTime = 0;
                  }
                }, 5000);
              }
            }
          } catch (e) {
            console.error("Failed to parse turret connection message:", e);
          }
        });

      };

      stompClient.onStompError = () => {
        if (!isMounted) return;
        setConnected(false);
      };

      stompClient.onWebSocketClose = () => {
        if (!isMounted) return;
        setConnected(false);
      };

      stompClient.activate();
      stompClientRef.current = stompClient;
    }

    connect();

    return () => {
      isMounted = false;
      if (notificationTimeoutRef.current) {
        clearTimeout(notificationTimeoutRef.current);
      }
      if (stompClientRef.current) {
        stompClientRef.current.deactivate();
      }
    };
  }, [updateRingingAudio, tc]);

  // Check if a specific line number is ringing globally
  const isLineRinging = (lineNo: string) => {
    return ringingLinesRef.current.has(lineNo);
  };

  // Check if a specific line number is in conversation anywhere
  const isLineInConversation = (lineNo: string) => {
    return conversationLinesRef.current.has(lineNo);
  };

  // Get all unique line numbers that this turret has data for
  const getTurretLineNumbers = (turretName: string): string[] => {
    const lineNumbers = new Set<string>();
    Array.from(lineDataMap.values())
      .filter(line => line.turretName === turretName)
      .forEach(line => lineNumbers.add(line.lineNo));
    return Array.from(lineNumbers);
  };

  // Group lines by turret - show lines that are ringing globally OR in conversation/hold
  const turretsWithLines: TurretWithLines[] = turrets.map(turret => {
    // Get lines that are either in conversation/hold on this turret OR ringing globally
    const lines = Array.from(lineDataMap.values()).filter(line => {
      if (line.turretName !== turret.turretName) return false;
      // Show if this line is in conversation or hold on this turret
      if (line.state === "Conversation" || line.state === "CommonHold") return true;
      // Show if this line number is ringing globally (for any turret that has this line)
      if (isLineRinging(line.lineNo)) return true;
      return false;
    });

    return { turret, lines };
  }).sort((a, b) => {
    // Priority: Ringing > Conversation > CommonHold > no active lines
    const statePriority = (lines: typeof a.lines) => {
      if (lines.some(l => isLineRinging(l.lineNo) && l.state !== "Conversation" && l.state !== "CommonHold")) return 0;
      if (lines.some(l => l.state === "Conversation")) return 1;
      if (lines.some(l => l.state === "CommonHold")) return 2;
      return 3;
    };
    const pa = statePriority(a.lines);
    const pb = statePriority(b.lines);
    if (pa !== pb) return pa - pb;
    // Within same priority, sort by most recent timestamp
    const latestTimestamp = (lines: typeof a.lines) =>
      lines.reduce((max, l) => l.timestamp && l.timestamp > max ? l.timestamp : max, "");
    return latestTimestamp(b.lines).localeCompare(latestTimestamp(a.lines));
  });

  const getStateColor = (state: string | null | undefined, shouldShake: boolean = false) => {
    if (!state) return "bg-muted text-muted-foreground";
    switch (state) {
      case "Conversation":
        return "bg-success/20 text-success";
      case "Ringing":
        return `bg-warning/20 text-warning ${shouldShake ? "animate-shake" : ""}`;
      case "CommonHold":
        return "bg-primary/20 text-primary";
      case "Idle":
        return "bg-secondary text-muted-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getStateIcon = (state: string | null | undefined) => {
    switch (state) {
      case "Conversation":
        return <PhoneCall className="w-4 h-4" />;
      case "Ringing":
        return <Phone className="w-4 h-4 animate-bounce" />;
      case "CommonHold":
        return <Clock className="w-4 h-4" />;
      default:
        return <PhoneOff className="w-4 h-4" />;
    }
  };

  // Calculate call statistics from WebSocket data
  const callStats = useMemo(() => {
    const lines = Array.from(lineDataMap.values());
    const conversationCount = lines.filter(l => l.state === "Conversation").length;
    const holdCount = lines.filter(l => l.state === "CommonHold").length;
    const ringingCount = ringingLinesRef.current.size;

    // Calculate idle: total channels from all turrets minus active states
    const totalChannels = turrets.reduce((sum, t) => sum + (t.noOfChannel || 0), 0);
    const activeLines = conversationCount + holdCount + ringingCount;
    const idleCount = Math.max(0, totalChannels - activeLines);

    return { conversationCount, ringingCount, holdCount, idleCount };
  }, [lineDataMap, turrets]);

  const ringingCount = ringingLinesRef.current.size;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-foreground">
          <Activity className="w-6 h-6 animate-pulse" />
          <span>{tc("dashboard:turret.loadingTurrets")}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5">
      {/* Notification Toast */}
      {showNotification && (
        <div className="fixed top-4 right-4 z-50 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2 bg-success/90 text-success-foreground px-4 py-3 rounded-lg shadow-lg">
            <Bell className="w-5 h-5" />
            <span className="font-medium">{tc("dashboard:realtime.liveUpdateReceived")}</span>
          </div>
        </div>
      )}

      {/* Call Statistics Chart with Status Controls */}
      <CallStatsChart
        conversationCount={callStats.conversationCount}
        ringingCount={callStats.ringingCount}
        holdCount={callStats.holdCount}
        idleCount={callStats.idleCount}
        statusControls={
          <>
            {/* Active Turrets */}
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-secondary/50">
              <Activity className="w-3.5 h-3.5 text-primary" />
              <span className="font-mono font-bold text-xs text-foreground">{turrets.length}</span>
            </div>

            {/* View Toggle */}
            <div className="flex items-center gap-0.5 bg-secondary/50 rounded p-0.5">
              <Button
                variant={viewMode === "cards" ? "default" : "ghost"}
                size="icon"
                onClick={() => setViewMode("cards")}
                className="h-6 w-6"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant={viewMode === "table" ? "default" : "ghost"}
                size="icon"
                onClick={() => setViewMode("table")}
                className="h-6 w-6"
              >
                <TableIcon className="w-3.5 h-3.5" />
              </Button>
            </div>

            {/* Mute Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleMute}
              className={`h-6 w-6 ${isMuted ? "text-muted-foreground" : "text-foreground"}`}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </Button>

            {/* WebSocket Status */}
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-secondary/50">
              {connected ? <Wifi className="w-3.5 h-3.5 text-success" /> : <WifiOff className="w-3.5 h-3.5 text-destructive" />}
              <span className={`text-xs font-medium ${connected ? "text-success" : "text-destructive"}`}>
                {connected ? tc("dashboard:realtime.connected") : tc("dashboard:realtime.disconnected")}
              </span>
            </div>
          </>
        }
      />

      {/* Turrets Content */}
      <div>
        {turretsWithLines.length > 0 ? (
          viewMode === "cards" ? (
            /* Cards Grid View */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-2">
              {turretsWithLines.map(({ turret, lines }) => (
                <div
                  key={turret.id || turret.turretName}
                  className="card-tactical rounded-lg p-2 relative overflow-hidden group transition-all duration-300 hover:glow-cyan"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-display text-sm font-bold text-foreground tracking-wider">{turret.turretName}</h3>
                      {turret.profileName && (
                        <p className="text-foreground text-xs mt-0.5">{tc("dashboard:turret.profile")}: {turret.profileName}</p>
                      )}
                    </div>
                    <div
                      className={`text-[9px] uppercase tracking-wider font-semibold px-1 py-1 rounded ${turret.isActive ? "bg-success/20 text-success" : "bg-muted text-muted-foreground"
                        }`}
                    >
                      {turret.isActive ? tc("dashboard:badges.active") : tc("dashboard:badges.inactive")}
                    </div>
                  </div>

                  {/* Network Info */}
                  {turret.ip && (
                    <div className="flex items-center gap-1 mb-1 text-foreground">
                      <Radio className="w-2.5 h-2.5 text-primary" />
                      <span className="font-mono text-xs">{turret.ip}</span>
                      {turret.port && <span className="font-mono text-xs">:{turret.port}</span>}
                    </div>
                  )}

                  {/* Lines Section */}
                  <div className="space-y-2">
                    <div className="text-xs text-foreground uppercase tracking-wider font-semibold mb-2">
                      {tc("dashboard:turret.lines")} ({lines.length})
                    </div>
                    {lines.length > 0 ? (
                      <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                        {lines.map((line) => {
                          const lineIsRinging = isLineRinging(line.lineNo);

                          const showRingingIndicator = lineIsRinging && line.state !== "Conversation" && line.state !== "CommonHold";
                          const showConversation = line.state === "Conversation";
                          const showHold = line.state === "CommonHold";

                          return (
                            <div
                              key={`${line.turretName}-${line.lineNo}`}
                              className="bg-secondary/30 rounded-lg p-3 border border-border/30 transition-all duration-300"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-sm font-bold text-foreground">
                                  {tc("dashboard:turret.line")} {line.lineNo}
                                </span>
                                {showConversation && (
                                  <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-semibold ${getStateColor("Conversation")}`}>
                                    {getStateIcon("Conversation")}
                                    <span>{tc("dashboard:callStates.conversation")}</span>
                                  </div>
                                )}
                                {showHold && (
                                  <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-semibold ${getStateColor("CommonHold")}`}>
                                    {getStateIcon("CommonHold")}
                                    <span>{tc("dashboard:callStates.hold")}</span>
                                  </div>
                                )}
                                {showRingingIndicator && (
                                  <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-semibold ${getStateColor("Ringing", true)}`}>
                                    {getStateIcon("Ringing")}
                                    <span>{tc("dashboard:callStates.ringing")}</span>
                                  </div>
                                )}
                              </div>
                              {line.partyNo && (
                                <div className="mt-2 text-xs">
                                  <span className="text-foreground">{tc("dashboard:turret.partyNo")}: </span>
                                  <span className="font-mono text-foreground">{line.partyNo}</span>
                                </div>
                              )}
                              {line.callDirection && (
                                <div className="mt-2 text-xs">
                                  <span className="text-foreground">{tc("dashboard:turret.direction")}: </span>
                                  <span
                                    className={`font-mono font-semibold ${line.callDirection === "INCOMING"
                                        ? "text-success"
                                        : "text-primary"
                                      }`}
                                  >
                                    {line.callDirection}
                                  </span>
                                </div>
                              )}

                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center text-foreground text-sm">
                        {tc("dashboard:turret.noLineData")}
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="pt-3 mt-3 border-t border-border/30 flex items-center justify-between">
                    {turret.noOfChannel && (
                      <span className="text-[10px] text-foreground">
                        {turret.noOfChannel} {turret.noOfChannel > 1 ? tc("dashboard:turret.channelsPlural") : tc("dashboard:turret.channels")}
                      </span>
                    )}
                    <span className="text-[10px] text-foreground">
                      {lines.filter(l => l.state === "Conversation").length} {tc("dashboard:turret.inConversation")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Table View */
            <div className="border border-border/30 rounded-lg overflow-hidden bg-card/50">
              <Table>
                <TableHeader>
                  <TableRow className="border-border/30 hover:bg-transparent">
                    <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("dashboard:tableHeaders.turretName")}</TableHead>
                    <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("dashboard:tableHeaders.profile")}</TableHead>
                    <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("dashboard:tableHeaders.ipAddress")}</TableHead>
                    <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("dashboard:tableHeaders.port")}</TableHead>
                    <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("dashboard:tableHeaders.channels")}</TableHead>
                    <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("dashboard:tableHeaders.activeLines")}</TableHead>
                    <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("dashboard:tableHeaders.status")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {turretsWithLines.map(({ turret, lines }) => {
                    const ringingLines = lines.filter(l => isLineRinging(l.lineNo) && l.state !== "Conversation" && l.state !== "CommonHold");
                    const conversationLines = lines.filter(l => l.state === "Conversation");
                    const holdLines = lines.filter(l => l.state === "CommonHold");

                    return (
                      <TableRow key={turret.id || turret.turretName} className="border-border/30 hover:bg-secondary/30">
                        <TableCell className="font-semibold text-foreground">{turret.turretName}</TableCell>
                        <TableCell className="font-semibold text-foreground">{turret.profileName || "-"}</TableCell>
                        <TableCell className="font-semibold text-sm text-foreground">{turret.ip || "-"}</TableCell>
                        <TableCell className="font-semibold text-sm text-foreground">{turret.port || "-"}</TableCell>
                        <TableCell className="font-semibold text-foreground">{turret.noOfChannel || "-"}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {conversationLines.length > 0 && (
                              <Badge className="bg-success/20 text-success border-success/30 hover:bg-success/30 gap-1">
                                <PhoneCall className="w-3 h-3" />
                                {conversationLines.length} {tc("dashboard:badges.conv")}
                              </Badge>
                            )}
                            {ringingLines.length > 0 && (
                              <Badge className="bg-warning/20 text-warning border-warning/30 hover:bg-warning/30 gap-1 animate-pulse">
                                <Phone className="w-3 h-3" />
                                {ringingLines.length} {tc("dashboard:badges.ring")}
                              </Badge>
                            )}
                            {holdLines.length > 0 && (
                              <Badge className="bg-primary/20 text-primary border-primary/30 hover:bg-primary/30 gap-1">
                                <Clock className="w-3 h-3" />
                                {holdLines.length} {tc("dashboard:badges.hold")}
                              </Badge>
                            )}
                            {lines.length === 0 && (
                              <span className="text-foreground text-sm">-</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={turret.isActive ? "default" : "destructive"}
                            className={turret.isActive
                              ? "bg-success/20 text-success border-success/30 hover:bg-success/30"
                              : "bg-destructive/20 text-destructive border-destructive/30 hover:bg-destructive/30"
                            }
                          >
                            {turret.isActive ? tc("dashboard:stats.active") : tc("dashboard:stats.inactive")}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Activity className="w-12 h-12 text-foreground mb-4" />
            <p className="text-lg text-foreground">{tc("dashboard:turret.noActiveTurrets")}</p>
            <p className="text-sm text-foreground/70 mt-1">{tc("dashboard:turret.waitingOnline")}</p>
          </div>
        )}
      </div>

      {/* Disconnect Warning Modal */}
      <Dialog open={disconnectWarning.show} onOpenChange={(open) => !open && dismissDisconnectWarning()}>
        <DialogContent className="sm:max-w-md border-destructive/50 bg-destructive/10">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-6 h-6 animate-pulse" />
              {tc("dashboard:alerts.recordingServiceTitle")}
            </DialogTitle>
            <DialogDescription className="text-destructive/80">
              {disconnectWarning.message || tc("dashboard:alerts.disconnectWarningDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end mt-4">
            <Button
              variant="destructive"
              onClick={dismissDisconnectWarning}
              className="gap-2"
            >
              <X className="w-4 h-4" />
              {tc("dashboard:alerts.dismiss")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Turret Disconnected Details Dialog */}
      <Dialog open={disconnectDetails.show} onOpenChange={(open) => !open && dismissDisconnectDetails()}>
        <DialogContent className="sm:max-w-lg border-destructive/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <WifiOff className="w-6 h-6 animate-pulse" />
              {tc("dashboard:alerts.turretDisconnectedTitle")}
            </DialogTitle>
            <DialogDescription className="text-destructive/80">
              {disconnectDetails.message || tc("dashboard:alerts.turretDisconnectedDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="space-y-1">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">{tc("dashboard:alerts.turretName")}</span>
                <p className="font-semibold text-foreground">{disconnectDetails.turretName || "-"}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">{tc("dashboard:alerts.reason")}</span>
                <p className="font-semibold text-destructive">{disconnectDetails.reason || "-"}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">{tc("dashboard:alerts.ipAddress")}</span>
                <p className="font-mono text-foreground">{disconnectDetails.ipAddress}{disconnectDetails.port ? `:${disconnectDetails.port}` : ""}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">{tc("dashboard:alerts.profile")}</span>
                <p className="text-foreground">{disconnectDetails.profileName || "-"}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">{tc("dashboard:alerts.officeLocation")}</span>
                <p className="text-foreground">{disconnectDetails.officeLocation || "-"}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">{tc("dashboard:alerts.timestamp")}</span>
                <p className="font-mono text-foreground text-xs">{disconnectDetails.timestamp || "-"}</p>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
              <span className="text-muted-foreground text-xs uppercase tracking-wider">{tc("dashboard:alerts.message")}</span>
              <p className="text-sm text-foreground mt-1">{disconnectDetails.message || tc("dashboard:alerts.noDetails")}</p>
            </div>
          </div>
          <div className="flex justify-end mt-2">
            <Button
              variant="destructive"
              onClick={dismissDisconnectDetails}
              className="gap-2"
            >
              <X className="w-4 h-4" />
              {tc("dashboard:alerts.dismiss")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default TurretDashboard;
