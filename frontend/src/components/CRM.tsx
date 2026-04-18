import React, { useEffect, useRef, useState, useCallback } from "react";
import { Bell, TrendingUp, Calendar, DollarSign, Building, Package, AlertCircle, X, PhoneCall } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { WS_BROKER_URL } from "@/lib/api";
import { useTranslation } from "react-i18next";
import type { Client as StompClientType, IFrame, IMessage } from "@stomp/stompjs";

interface CRMDeal {
    date: string;
    tradeVolume: number | null;
    amount: number;
    partyName: string;
    instrument: string | null;
    commission: number | null;
    id: string;
    type: string | null;
}

interface CRMDealsMessage {
    showDeals: boolean;
    deals: CRMDeal[];
    action: string;
    type: "CRM_DEALS";
    partyNumber: string;
    message: string;
    timestamp: string;
}

interface CRMDealsDashboardProps {
    username?: string;
}

function CRMDealsDashboard({ username }: CRMDealsDashboardProps) {
    const { t } = useTranslation("dashboard");
    const { t: tc } = useTranslation("common");
    const [deals, setDeals] = useState<CRMDeal[]>([]);
    const [crmMessages, setCrmMessages] = useState<CRMDealsMessage[]>([]);
    const [showCallModal, setShowCallModal] = useState(false);
    const [currentCallData, setCurrentCallData] = useState<CRMDealsMessage | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [showNotification, setShowNotification] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const stompClientRef = useRef<StompClientType | null>(null);
    const notificationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const modalTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [recentParties, setRecentParties] = useState<Set<string>>(new Set());

    const actualUsername = username || localStorage.getItem("username");
    const STORAGE_KEY = `crm-dashboard-${actualUsername}`;

    // Format currency
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(amount);
    };

    // Format date
    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    useEffect(() => {
        const stored = sessionStorage.getItem(STORAGE_KEY);

        if (stored) {
            try {
                const parsed = JSON.parse(stored);

                setCrmMessages(parsed.crmMessages || []);
                setDeals(parsed.deals || []);
                setRecentParties(new Set(parsed.recentParties || []));
            } catch (err) {
                console.error("Failed to restore CRM session data");
            }
        }
    }, [STORAGE_KEY]);


    useEffect(() => {
        const dataToStore = {
            crmMessages,
            deals,
            recentParties: Array.from(recentParties),
        };

        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(dataToStore));
    }, [crmMessages, deals, recentParties, STORAGE_KEY]);


    // Format time
    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    // Get badge color based on deal type
    const getDealTypeBadge = (type: string | null) => {
        if (!type) return 'bg-gray-100 text-gray-800 hover:bg-gray-100';

        switch (type) {
            case 'Equity Trade':
                return 'bg-blue-100 text-blue-800 hover:bg-blue-100';
            case 'Bond Trade':
                return 'bg-green-100 text-green-800 hover:bg-green-100';
            case 'Derivatives':
                return 'bg-purple-100 text-purple-800 hover:bg-purple-100';
            case 'Commodities':
                return 'bg-amber-100 text-amber-800 hover:bg-amber-100';
            default:
                return 'bg-gray-100 text-gray-800 hover:bg-gray-100';
        }
    };

    // Get icon based on instrument
    const getInstrumentIcon = (instrument: string | null) => {
        if (!instrument) return <Building className="w-4 h-4" />;

        switch (instrument) {
            case 'Stocks':
                return <TrendingUp className="w-4 h-4" />;
            case 'Corporate Bonds':
                return <DollarSign className="w-4 h-4" />;
            case 'Options':
                return <Package className="w-4 h-4" />;
            case 'Gold Futures':
                return <DollarSign className="w-4 h-4" />;
            default:
                return <Building className="w-4 h-4" />;
        }
    };

    // Show call modal with data
    const showCallModalWithData = useCallback((data: CRMDealsMessage) => {
        setCurrentCallData(data);
        setShowCallModal(true);

        // Add party to recent parties
        setRecentParties(prev => new Set(prev).add(data.partyNumber));

        // Auto close modal after 5 seconds
        if (modalTimeoutRef.current) {
            clearTimeout(modalTimeoutRef.current);
        }
        modalTimeoutRef.current = setTimeout(() => {
            setShowCallModal(false);
        }, 5000);
    }, []);

    // Close modal manually or when CALL_ENDED
    const closeModal = useCallback(() => {
        setShowCallModal(false);
        setCurrentCallData(null);
        if (modalTimeoutRef.current) {
            clearTimeout(modalTimeoutRef.current);
        }
    }, []);

    // Handle CALL_ENDED message
    const handleCallEnded = useCallback((data: CRMDealsMessage) => {
        // Close the modal if it's open for the same party
        if (currentCallData?.partyNumber === data.partyNumber) {
            closeModal();
        }

        // Show notification that call ended
        toast({
            title: t("dashboard:realtime.callEnded"),
            description: t("dashboard:realtime.callEndedDesc", "Call with {{party}} has ended", { party: data.partyNumber }),
            duration: 3000,
        });
    }, [currentCallData, closeModal, t]);

    // WebSocket connection
    useEffect(() => {
        let stompClient: StompClientType | undefined;
        let isMounted = true;

        async function connect() {
            try {
                const { Client: StompClient } = await import("@stomp/stompjs");

                const actualUsername = username || localStorage.getItem("username") || "user1";

                stompClient = new StompClient({
                    brokerURL: WS_BROKER_URL,
                    debug: () => { },
                    reconnectDelay: 5000,
                });

                stompClient.onConnect = () => {
                    if (!isMounted) return;

                    setIsConnected(true);
                    setIsLoading(false);

                    const queueName = `/queue/deals-${actualUsername}`;

                    stompClient.subscribe(queueName, (message: IMessage) => {
                        try {
                            const data: CRMDealsMessage = JSON.parse(message.body);

                            if (data.type === "CRM_DEALS") {
                                // Handle CALL_ENDED action - DON'T store in table, just close modal
                                if (data.action === "CALL_ENDED") {
                                    handleCallEnded(data);
                                    return; // Don't store CALL_ENDED messages in table
                                }

                                // Store only CONVERSATION_START and other actions (not CALL_ENDED)
                                // Insert new CRM message at the beginning
                                setCrmMessages(prev => [data, ...prev.slice(0, 49)]); // Keep last 50 messages

                                // Add deals to the deals list (prepend)
                                if (data.deals && data.deals.length > 0) {
                                    setDeals(prev => {
                                        const newDeals = data.deals || [];
                                        return [...newDeals, ...prev.slice(0, 49)]; // Keep last 50 deals
                                    });
                                }

                                // Show modal for CONVERSATION_START
                                if (data.action === "CONVERSATION_START") {
                                    showCallModalWithData(data);
                                }

                                // Show notification
                                setShowNotification(true);
                                if (notificationTimeoutRef.current) {
                                    clearTimeout(notificationTimeoutRef.current);
                                }
                                notificationTimeoutRef.current = setTimeout(() => {
                                    setShowNotification(false);
                                }, 3000);

                                toast({
                                    title: t("dashboard:realtime.newCrmData"),
                                    description: data.message || t("dashboard:realtime.newCrmData"),
                                    duration: 3000,
                                });
                            }
                        } catch (e) {
                            console.error("Failed to parse CRM message:", e);
                            toast({
                                title: tc("common:status.error"),
                                description: "Failed to parse CRM data",
                                variant: "destructive",
                            });
                        }
                    });
                };

                stompClient.onStompError = (frame: IFrame) => {
                    if (!isMounted) return;
                    console.error("STOMP error:", frame);
                    setIsConnected(false);
                    setIsLoading(false);
                };

                stompClient.onWebSocketClose = () => {
                    if (!isMounted) return;
                    setIsConnected(false);
                };

                stompClient.activate();
                stompClientRef.current = stompClient;
            } catch (error) {
                console.error("Failed to initialize WebSocket:", error);
                setIsLoading(false);
                setIsConnected(false);
            }
        }

        connect();

        return () => {
            isMounted = false;
            if (notificationTimeoutRef.current) {
                clearTimeout(notificationTimeoutRef.current);
            }
            if (modalTimeoutRef.current) {
                clearTimeout(modalTimeoutRef.current);
            }
            if (stompClientRef.current) {
                stompClientRef.current.deactivate();
            }
        };
    }, [username, showCallModalWithData, handleCallEnded, t, tc]);

    // Loading skeleton
    if (isLoading) {
        return (
            <div className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-10 w-32" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[1, 2, 3].map((i) => (
                        <Skeleton key={i} className="h-32 w-full" />
                    ))}
                </div>
                <Skeleton className="h-[400px] w-full" />
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            {/* Notification Toast */}
            {showNotification && (
                <div className="fixed top-4 right-4 z-50 animate-in fade-in slide-in-from-top-2">
                    <div className="flex items-center gap-2 bg-success/90 text-success-foreground px-4 py-3 rounded-lg shadow-lg">
                        <Bell className="w-5 h-5" />
                        <span className="font-medium">{t("dashboard:realtime.dataUpdated")}</span>
                    </div>
                </div>
            )}

            {/* Call Modal - Shows when CONVERSATION_START */}
            <Dialog open={showCallModal} onOpenChange={(open) => !open && closeModal()}>
                <DialogContent className="sm:max-w-md max-h-[85vh] flex flex-col border-primary/50 bg-card">
                    <DialogHeader className="shrink-0">
                        <DialogTitle className="flex items-center gap-2 text-primary">
                            <PhoneCall className="w-6 h-6 animate-pulse" />
                            {t("dashboard:crm.incomingCallTitle")}
                        </DialogTitle>
                        <DialogDescription>
                            {t("dashboard:crm.party")}: {currentCallData?.partyNumber}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto min-h-0">
                        {currentCallData && currentCallData.deals.length > 0 ? (
                            <div className="space-y-4">
                                <div className="text-sm font-semibold">{t("dashboard:crm.recentDeals")}</div>
                                {currentCallData.deals.map((deal, index) => (
                                    <div key={deal.id || index} className="border rounded-lg p-3 bg-secondary/20">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <div className="font-bold text-foreground">{deal.partyName}</div>
                                                <div className="text-sm text-foreground/70">
                                                    {deal.date && formatDate(deal.date)}
                                                </div>
                                            </div>
                                            <div className="font-bold text-lg text-primary">
                                                {formatCurrency(deal.amount)}
                                            </div>
                                        </div>
                                        {deal.instrument && (
                                            <div className="flex items-center gap-2 mt-2">
                                                {getInstrumentIcon(deal.instrument)}
                                                <span className="text-sm">{deal.instrument}</span>
                                            </div>
                                        )}
                                    </div>
                                ))}
                                <div className="text-xs text-foreground/60">
                                    {t("dashboard:crm.message")}: {currentCallData.message}
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-6 text-foreground/70">
                                {t("dashboard:crm.noDealsData")}
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end pt-4 shrink-0 border-t border-border/30">
                        <Button
                            variant="outline"
                            onClick={closeModal}
                            className="gap-2"
                        >
                            <X className="w-4 h-4" />
                            {tc("common:actions.close")}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t("dashboard:crm.title")}</h1>
                    <p className="text-muted-foreground">
                        {t("dashboard:crm.subtitle")}
                    </p>
                </div>

                <div className="flex items-center gap-4">
                    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${isConnected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                        <span className="text-sm font-medium">
                            {isConnected ? t("dashboard:realtime.connected") : t("dashboard:realtime.disconnected")}
                        </span>
                    </div>

                    <Badge variant="outline" className="gap-2">
                        <Bell className="w-3 h-3" />
                        {crmMessages.length} {t("dashboard:crm.messages")}
                    </Badge>

                    <Badge variant="outline" className="gap-2">
                        <PhoneCall className="w-3 h-3" />
                        {recentParties.size} {t("dashboard:crm.recentParties")}
                    </Badge>
                </div>
            </div>

            {/* CRM Messages Table - Will NOT show CALL_ENDED messages */}
            <Card>
                <CardHeader>
                    <CardTitle>{t("dashboard:crm.todayCalls")}</CardTitle>
                    {/* <CardDescription>
                        Real-time CRM messages with party data (excluding CALL_ENDED)
                    </CardDescription> */}
                </CardHeader>
                <CardContent>
                    {crmMessages.length > 0 ? (
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>{t("dashboard:crm.action")}</TableHead>
                                        <TableHead>{tc("common:labels.type")}</TableHead>
                                        <TableHead>{t("dashboard:crm.partyNumber")}</TableHead>
                                        <TableHead>{t("dashboard:crm.message")}</TableHead>
                                        <TableHead>{t("dashboard:crm.dealsCount")}</TableHead>
                                        <TableHead>{t("dashboard:crm.timestamp")}</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {crmMessages.map((msg, index) => (
                                        <TableRow key={`${msg.partyNumber}-${msg.timestamp}-${index}`}>
                                            <TableCell>
                                                <Badge variant={
                                                    msg.action === "CONVERSATION_START" ? "default" : "secondary"
                                                }>
                                                    {msg.action}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                                                    {msg.type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="font-mono font-bold">
                                                {msg.partyNumber}
                                            </TableCell>
                                            <TableCell className="max-w-xs truncate">
                                                {msg.message}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline">
                                                    {msg.deals?.length || 0}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <Calendar className="w-4 h-4 text-muted-foreground" />
                                                    <span className="text-sm">
                                                        {formatTime(msg.timestamp)}
                                                    </span>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <AlertCircle className="w-12 h-12 text-muted-foreground mb-4" />
                            <h3 className="text-lg font-semibold">{t("dashboard:crm.noCrmMessages")}</h3>
                            <p className="text-sm text-muted-foreground mt-1">
                                {isConnected
                                    ? t("dashboard:crm.waitingCrmData")
                                    : t("dashboard:crm.checkConnection")}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Deals Table */}
            {/* <Card>
        <CardHeader>
          <CardTitle>Recent Deals</CardTitle>
          <CardDescription>
            Latest deals from CRM system
          </CardDescription>
        </CardHeader>
        <CardContent>
          {deals.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Party Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Instrument</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>ID</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deals.map((deal, index) => (
                    <TableRow key={`${deal.id}-${index}`}>
                      <TableCell className="font-medium">
                        {deal.partyName}
                      </TableCell>
                      <TableCell>
                        <Badge className={getDealTypeBadge(deal.type)}>
                          {deal.type || "N/A"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getInstrumentIcon(deal.instrument)}
                          <span>{deal.instrument || "N/A"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-bold text-primary">
                        {formatCurrency(deal.amount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          {deal.date ? formatDate(deal.date) : "N/A"}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {deal.id}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">No deals data available</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Waiting for deals data from CRM system...
              </p>
            </div>
          )}
        </CardContent>
      </Card> */}
        </div>
    );
}

export default CRMDealsDashboard;
