import { useState, useEffect, useMemo } from "react";
import { Phone, RotateCcw, TrendingUp, BarChart3, FileText, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import ReportSkeleton from "@/components/skeletons/ReportSkeleton";
import TablePagination from "@/components/TablePagination";
import { PageStatsHeader } from "@/components/PageStatsHeader";
import { usePagination } from "@/hooks/usePagination";
import { useDebounce } from "@/hooks/useDebounce";
import { apiFetch, ENDPOINTS } from "@/lib/api";
import { formatDataForExport, exportToExcel } from "@/lib/excelExport";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface IPPhoneAuditData {
  id: string;
  callDisconnectDateTime: string;
  deviceIdentifier: string;
  callId: string;
  partyNumber: string;
  state: string;
  createdOn: string;
}

const IPPhoneAuditReport = () => {
  const { t } = useTranslation();
  const { t: tc } = useTranslation();

  const [allData, setAllData] = useState<IPPhoneAuditData[]>([]);
  const [filteredData, setFilteredData] = useState<IPPhoneAuditData[]>([]);
  const todayStr = new Date().toISOString().split("T")[0];
  const [filters, setFilters] = useState({
    startDate: todayStr,
    endDate: todayStr,
    deviceIdentifier: "",
    callId: "",
    state: "",
  });
  const [loading, setLoading] = useState(true);
  const [initialLoad, setInitialLoad] = useState(true);

  const {
    paginatedData,
    currentPage,
    pageSize,
    totalItems,
    handlePageChange,
    handlePageSizeChange,
  } = usePagination({ data: filteredData });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<IPPhoneAuditData[]>(ENDPOINTS.IP_PHONE_AUDIT);
      setAllData(data);
      setFilteredData(data);
    } catch (error) {
      console.error("Failed to fetch IP phone audit data:", error);
      toast.error("Failed to fetch IP phone audit data");
      setAllData([]);
      setFilteredData([]);
    } finally {
      setLoading(false);
      setInitialLoad(false);
    }
  };

  const debouncedFilters = useDebounce(filters, 300);

  useEffect(() => {
    applyFilters();
  }, [debouncedFilters, allData]);

  const applyFilters = () => {
    let result = [...allData];
    const f = debouncedFilters;

    if (f.startDate) {
      result = result.filter((item) => {
        const itemDate = item.callDisconnectDateTime ? new Date(item.callDisconnectDateTime).toISOString().split("T")[0] : "";
        return itemDate >= f.startDate;
      });
    }

    if (f.endDate) {
      result = result.filter((item) => {
        const itemDate = item.callDisconnectDateTime ? new Date(item.callDisconnectDateTime).toISOString().split("T")[0] : "";
        return itemDate <= f.endDate;
      });
    }

    if (f.deviceIdentifier) {
      result = result.filter((item) =>
        item.deviceIdentifier?.toLowerCase().includes(f.deviceIdentifier.toLowerCase())
      );
    }

    if (f.callId) {
      result = result.filter((item) =>
        item.callId?.toLowerCase().includes(f.callId.toLowerCase())
      );
    }

    if (f.state) {
      result = result.filter((item) =>
        item.state?.toLowerCase().includes(f.state.toLowerCase())
      );
    }

    setFilteredData(result);
  };

  // Calculate stats
  const stats = useMemo(() => {
    const connectionCleared = allData.filter(d => d.state?.toLowerCase() === "connectioncleared").length;
    const connected = allData.filter(d => d.state?.toLowerCase() === "connected").length;
    const disconnected = allData.filter(d => d.state?.toLowerCase() === "disconnected").length;
    return { connectionCleared, connected, disconnected };
  }, [allData]);

  // Chart data - lighter colors with 60% opacity
  const stateChartData = useMemo(() => [
    { name: "Cleared", value: stats.connectionCleared, fill: "hsla(0, 84%, 55%, 0.5)" },
    { name: "Connected", value: stats.connected, fill: "hsla(142, 76%, 45%, 0.6)" },
    { name: "Disconn", value: stats.disconnected, fill: "hsla(38, 92%, 55%, 0.6)" },
  ], [stats]);

  const timeChartData = useMemo(() => {
    const hours: Record<string, number> = {};
    allData.forEach(d => {
      const hour = new Date(d.callDisconnectDateTime).getHours();
      const label = `${hour}:00`;
      hours[label] = (hours[label] || 0) + 1;
    });
    const colors = ["hsla(180, 100%, 45%, 0.6)", "hsla(142, 76%, 45%, 0.6)", "hsla(38, 92%, 55%, 0.6)", "hsla(0, 84%, 55%, 0.5)"];
    return Object.entries(hours).slice(0, 6).map(([name, value], i) => ({
      name,
      value,
      fill: colors[i % colors.length],
    }));
  }, [allData]);

  // Header stats
  const headerStats = [
    { label: tc('common:labels.total'), value: allData.length, icon: FileText, color: "text-primary", bgColor: "bg-primary/10" },
    { label: tc('common:status.connected'), value: stats.connected, icon: CheckCircle, color: "text-success", bgColor: "bg-success/10" },
    { label: "Cleared", value: stats.connectionCleared, icon: XCircle, color: "text-destructive", bgColor: "bg-destructive/10" },
    { label: "Disconn", value: stats.disconnected, icon: AlertCircle, color: "text-warning", bgColor: "bg-warning/10" },
  ];

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const resetFilters = () => {
    const t = new Date().toISOString().split("T")[0];
    setFilters({
      startDate: t,
      endDate: t,
      deviceIdentifier: "",
      callId: "",
      state: "",
    });
  };

  const formatDateTime = (timestamp: string) => {
    if (!timestamp) return "N/A";
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const getStateVariant = (state: string) => {
    if (!state) return "bg-secondary/50 text-foreground";

    switch (state.toLowerCase()) {
      case "connectioncleared":
        return "bg-destructive/20 text-destructive border-destructive/30";
      case "connected":
        return "bg-success/20 text-success border-success/30";
      case "disconnected":
        return "bg-warning/20 text-warning border-warning/30";
      default:
        return "bg-secondary/50 text-foreground";
    }
  };

  const handleExportToExcel = () => {
    try {
      if (filteredData.length === 0) {
        toast.error("No data available to export");
        return;
      }

      // Format data for export
      const exportData = formatDataForExport(filteredData, ['callDisconnectDateTime', 'createdOn']);

      // Export to Excel
      exportToExcel(exportData, "IP_Phone_Audit_Report", "IP Phone Audit Data");

      toast.success(`Exported ${filteredData.length} records to Excel`);
    } catch (error) {
      console.error("Failed to export data:", error);
      toast.error("Failed to export data to Excel");
    }
  };

  if (initialLoad && loading) {
    return <ReportSkeleton columns={6} filterCount={5} />;
  }

  return (
    <div className="p-6 space-y-5">
      {/* Compact Stats Header */}
      <PageStatsHeader
        title={t('reports:pages.ipPhoneAudit.title')}
        titleIcon={<Phone className="w-4 h-4 text-primary" />}
        chart1={{
          title: t('reports:charts.states'),
          icon: <BarChart3 className="w-3 h-3 text-primary" />,
          data: stateChartData,
        }}
        chart2={{
          title: t('reports:charts.byHour'),
          icon: <TrendingUp className="w-3 h-3 text-primary" />,
          data: timeChartData,
        }}
        stats={headerStats}
        controls={
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportToExcel}
            className="h-7 text-[10px] border-border/50 text-foreground hover:text-foreground"
            disabled={loading}
          >
            <FileText className="h-3 w-3 mr-1" />
            {t('reports:export.button')}
          </Button>
        }
      />

      {/* Filters */}
      <div className="p-3 rounded-lg bg-card border border-border/30">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="space-y-1">
            <Label className="text-foreground text-[10px]">{t('reports:filters.startDate')}</Label>
            <Input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
              className="h-7 text-[10px] bg-secondary/50 border-border/50 focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-foreground text-[10px]">{t('reports:filters.endDate')}</Label>
            <Input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
              className="h-7 text-[10px] bg-secondary/50 border-border/50 focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-foreground text-[10px]">{t('reports:filters.deviceIdentifier')}</Label>
            <Input
              name="deviceIdentifier"
              placeholder={tc('common:labels.all')}
              value={filters.deviceIdentifier}
              onChange={handleFilterChange}
              className="h-7 text-[10px] bg-secondary/50 border-border/50 focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-foreground text-[10px]">{t('reports:filters.callId')}</Label>
            <Input
              name="callId"
              placeholder={tc('common:labels.all')}
              value={filters.callId}
              onChange={handleFilterChange}
              className="h-7 text-[10px] bg-secondary/50 border-border/50 focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-foreground text-[10px]">{t('reports:filters.state')}</Label>
            <Input
              name="state"
              placeholder={tc('common:labels.all')}
              value={filters.state}
              onChange={handleFilterChange}
              className="h-7 text-[10px] bg-secondary/50 border-border/50 focus:border-primary"
            />
          </div>
          <div className="flex items-end">
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="w-full h-7 text-[10px] border-border/50 text-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              {tc('common:actions.reset')}
            </Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="border border-border/30 rounded-lg overflow-hidden bg-card/50">
        <Table>
          <TableHeader>
            <TableRow className="border-border/30 hover:bg-transparent">
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{t('reports:columns.disconnectTime')}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{t('reports:columns.deviceId')}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{t('reports:columns.callId')}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{t('reports:columns.partyNumber')}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{t('reports:columns.state')}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{t('reports:columns.createdOn')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length > 0 ? (
              paginatedData.map((item, index) => (
                <TableRow key={item.id || index} className="border-border/30 hover:bg-secondary/30">
                  <TableCell className="font-semibold text-sm text-foreground">{item.callDisconnectDateTime}</TableCell>
                  <TableCell className="font-semibold text-sm text-foreground">{item.deviceIdentifier || "N/A"}</TableCell>
                  <TableCell className="font-semibold text-sm text-foreground">{item.callId || "N/A"}</TableCell>
                  <TableCell className="font-semibold text-foreground">{item.partyNumber || "N/A"}</TableCell>
                  <TableCell>
                    <Badge className={getStateVariant(item.state)}>{item.state || "UNKNOWN"}</Badge>
                  </TableCell>
                  <TableCell className="font-semibold text-sm text-foreground">
                    {item.createdOn ? new Date(item.createdOn).toLocaleString() : "N/A"}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-foreground">
                  {t('reports:noData')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <TablePagination
          currentPage={currentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>
    </div>
  );
};

export default IPPhoneAuditReport;
