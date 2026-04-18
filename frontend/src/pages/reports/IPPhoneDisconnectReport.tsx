import { useState, useEffect, useMemo } from "react";
import { PhoneOff, RotateCcw, TrendingUp, BarChart3, AlertTriangle, FileText, CheckCircle, XCircle } from "lucide-react";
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

interface IPPhoneDisconnectData {
  id: string;
  createdOn: string;
  deviceIdentifier: string;
  callId: string;
  partyNumber: string;
  reson: string;
}

const IPPhoneDisconnectReport = () => {
  const { t } = useTranslation();
  const { t: tc } = useTranslation();

  const [allData, setAllData] = useState<IPPhoneDisconnectData[]>([]);
  const [filteredData, setFilteredData] = useState<IPPhoneDisconnectData[]>([]);
  const todayStr = new Date().toISOString().split("T")[0];
  const [filters, setFilters] = useState({
    startDate: todayStr,
    endDate: todayStr,
    deviceIdentifier: "",
    callId: "",
    reason: "",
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
      const data = await apiFetch<IPPhoneDisconnectData[]>(ENDPOINTS.IP_PHONE_DISCONNECT);
      setAllData(data);
      setFilteredData(data);
    } catch (error) {
      console.error("Failed to fetch IP phone disconnect data:", error);
      toast.error("Failed to fetch IP phone disconnect data");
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
        const itemDate = item.createdOn ? new Date(item.createdOn).toISOString().split("T")[0] : "";
        return itemDate >= f.startDate;
      });
    }

    if (f.endDate) {
      result = result.filter((item) => {
        const itemDate = item.createdOn ? new Date(item.createdOn).toISOString().split("T")[0] : "";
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

    if (f.reason) {
      result = result.filter((item) =>
        item.reson?.toLowerCase().includes(f.reason.toLowerCase())
      );
    }

    setFilteredData(result);
  };

  // Calculate stats
  const stats = useMemo(() => {
    const serviceNotFound = allData.filter(d => d.reson?.toLowerCase() === "service not found").length;
    const normalClearing = allData.filter(d => d.reson?.toLowerCase() === "normal call clearing").length;
    const userBusy = allData.filter(d => d.reson?.toLowerCase() === "user busy").length;
    const other = allData.length - serviceNotFound - normalClearing - userBusy;
    return { serviceNotFound, normalClearing, userBusy, other };
  }, [allData]);

  // Chart data - lighter colors with 60% opacity
  const reasonChartData = useMemo(() => [
    { name: "Not Found", value: stats.serviceNotFound, fill: "hsla(0, 84%, 55%, 0.5)" },
    { name: "Normal", value: stats.normalClearing, fill: "hsla(142, 76%, 45%, 0.6)" },
    { name: "Busy", value: stats.userBusy, fill: "hsla(38, 92%, 55%, 0.6)" },
    { name: "Other", value: stats.other, fill: "hsla(220, 10%, 60%, 0.5)" },
  ], [stats]);

  const timeChartData = useMemo(() => {
    const days: Record<string, number> = {};
    allData.forEach(d => {
      const date = d.createdOn?.split(" ")[0] || "Unknown";
      days[date] = (days[date] || 0) + 1;
    });
    const colors = ["hsla(180, 100%, 45%, 0.6)", "hsla(0, 84%, 55%, 0.5)", "hsla(38, 92%, 55%, 0.6)", "hsla(142, 76%, 45%, 0.6)"];
    return Object.entries(days).slice(-5).map(([name, value], i) => ({
      name: name.slice(5),
      value,
      fill: colors[i % colors.length],
    }));
  }, [allData]);

  // Header stats
  const headerStats = [
    { label: tc('common:labels.total'), value: allData.length, icon: FileText, color: "text-primary", bgColor: "bg-primary/10" },
    { label: "Normal", value: stats.normalClearing, icon: CheckCircle, color: "text-success", bgColor: "bg-success/10" },
    { label: "Not Found", value: stats.serviceNotFound, icon: XCircle, color: "text-destructive", bgColor: "bg-destructive/10" },
    { label: "Busy", value: stats.userBusy, icon: AlertTriangle, color: "text-warning", bgColor: "bg-warning/10" },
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
      reason: "",
    });
  };

  const formatDateTime = (dateString: string) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const getReasonVariant = (reason: string) => {
    if (!reason) return "bg-secondary/50 text-foreground";

    switch (reason.toLowerCase()) {
      case "service not found":
        return "bg-destructive/20 text-destructive border-destructive/30";
      case "normal call clearing":
        return "bg-success/20 text-success border-success/30";
      case "user busy":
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

      const exportData = formatDataForExport(filteredData, ['createdOn']);
      exportToExcel(exportData, "IP_Phone_Disconnect_Report", "Disconnect Data");
      toast.success(`Exported ${filteredData.length} records to Excel`);
    } catch (error) {
      console.error("Failed to export data:", error);
      toast.error("Failed to export data to Excel");
    }
  };

  if (initialLoad && loading) {
    return <ReportSkeleton columns={5} filterCount={5} />;
  }

  return (
    <div className="p-6 space-y-5">
      {/* Compact Stats Header */}
      <PageStatsHeader
        title={t('reports:pages.ipPhoneDisconnect.title')}
        titleIcon={<PhoneOff className="w-4 h-4 text-destructive" />}
        chart1={{
          title: t('reports:charts.reasons'),
          icon: <BarChart3 className="w-3 h-3 text-destructive" />,
          data: reasonChartData,
        }}
        chart2={{
          title: t('reports:charts.timeline'),
          icon: <TrendingUp className="w-3 h-3 text-destructive" />,
          data: timeChartData,
        }}
        stats={headerStats}
        controls={
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportToExcel}
            className="h-7 text-xs border-border/50 text-foreground hover:text-foreground"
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
            <Label className="text-foreground text-[10px]">{t('reports:filters.reason')}</Label>
            <Input
              name="reason"
              placeholder={tc('common:labels.all')}
              value={filters.reason}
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
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{t('reports:columns.reason')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length > 0 ? (
              paginatedData.map((item, index) => (
                <TableRow key={item.id || index} className="border-border/30 hover:bg-secondary/30">
                  <TableCell className="font-semibold text-sm text-foreground">{item.createdOn}</TableCell>
                  <TableCell className="font-semibold text-sm text-foreground">{item.deviceIdentifier || "N/A"}</TableCell>
                  <TableCell className="font-semibold text-sm text-foreground">{item.callId || "N/A"}</TableCell>
                  <TableCell className="font-semibold text-foreground">{item.partyNumber || "N/A"}</TableCell>
                  <TableCell>
                    <Badge className={`${getReasonVariant(item.reson)} flex items-center gap-1 w-fit`}>
                      <AlertTriangle className="h-3 w-3" />
                      {item.reson || "UNKNOWN"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-foreground">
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

export default IPPhoneDisconnectReport;
