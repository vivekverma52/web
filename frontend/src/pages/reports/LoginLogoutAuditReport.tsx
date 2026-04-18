import { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { Calendar as CalendarIcon, RotateCcw, LogIn, TrendingUp, Users, FileText, CheckCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, ENDPOINTS } from "@/lib/api";
import { formatArrayDateForExport, exportToExcel } from "@/lib/excelExport";
import { useDebounce } from "@/hooks/useDebounce";
import TablePagination from "@/components/TablePagination";
import ReportSkeleton from "@/components/skeletons/ReportSkeleton";
import { PageStatsHeader } from "@/components/PageStatsHeader";
import { toast } from "sonner";

interface SessionData {
  id: number;
  turretName: string;
  loginTime: number[] | null;
  logoutTime: number[] | null;
  loginState: string;
  logoutState: string;
  sessionDuration: string;
  status: string;
}

interface ApiResponse {
  success: boolean;
  message: string;
  data: {
    content: SessionData[];
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

interface Filters {
  startDate: Date;
  endDate: Date;
  turretName: string;
}

const LoginLogoutAuditReport = () => {
  const { t: tc } = useTranslation();
  const [pageData, setPageData] = useState<SessionData[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [filters, setFilters] = useState<Filters>({
    startDate: new Date(),
    endDate: new Date(),
    turretName: "",
  });
  const [startDateOpen, setStartDateOpen] = useState(false);
  const [endDateOpen, setEndDateOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const debouncedTurretName = useDebounce(filters.turretName, 300);

  const handlePageChange = (page: number) => setCurrentPage(page);
  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  // Stable date strings to use as effect dependencies
  const startDateStr = format(filters.startDate, "yyyy-MM-dd");
  const endDateStr = format(filters.endDate, "yyyy-MM-dd");

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const response = await apiFetch<ApiResponse>(
          `${ENDPOINTS.LOGIN_LOGOUT_SESSIONS}?startDate=${startDateStr}&endDate=${endDateStr}&page=${currentPage - 1}&size=${pageSize}`
        );

        if (response.success && response.data?.content) {
          setPageData(response.data.content);
          setTotalItems(response.data.totalItems);
        } else {
          setPageData([]);
          setTotalItems(0);
        }
      } catch (error) {
        console.error("Error fetching login/logout data:", error);
        setPageData([]);
        setTotalItems(0);
      } finally {
        setIsLoading(false);
        setInitialLoad(false);
      }
    };

    fetchData();
  }, [startDateStr, endDateStr, currentPage, pageSize]);

  // Reset to page 1 when dates change
  useEffect(() => {
    setCurrentPage(1);
  }, [startDateStr, endDateStr]);

  // Client-side turret name filter within the current page
  const filteredData = debouncedTurretName
    ? pageData.filter((item) =>
        (item.turretName ?? "").toLowerCase().includes(debouncedTurretName.toLowerCase())
      )
    : pageData;

  // Calculate stats from current page
  const stats = useMemo(() => {
    const active = pageData.filter((s) => (s.status ?? "").toLowerCase() === "active").length;
    const completed = pageData.filter((s) => (s.status ?? "").toLowerCase() === "completed").length;
    const turretCounts: Record<string, number> = {};
    pageData.forEach((d) => {
      const name = d.turretName ?? "Unknown";
      turretCounts[name] = (turretCounts[name] || 0) + 1;
    });
    const uniqueTurrets = Object.keys(turretCounts).length;
    return { active, completed, uniqueTurrets, turretCounts };
  }, [pageData]);

  // Chart data
  const statusChartData = useMemo(() => [
    { name: tc("common:status.active"), value: stats.active, fill: "hsla(142, 76%, 45%, 0.6)" },
    { name: tc("common:status.completed"), value: stats.completed, fill: "hsla(220, 10%, 60%, 0.5)" },
  ], [stats, tc]);

  const turretChartData = useMemo(() => {
    const colors = ["hsla(180, 100%, 45%, 0.6)", "hsla(142, 76%, 45%, 0.6)", "hsla(38, 92%, 55%, 0.6)", "hsla(0, 84%, 55%, 0.5)"];
    return Object.entries(stats.turretCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, value], i) => ({
        name: name.length > 8 ? name.slice(0, 8) + "..." : name,
        value,
        fill: colors[i % colors.length],
      }));
  }, [stats.turretCounts]);

  // Header stats
  const headerStats = [
    { label: tc("common:labels.total"), value: totalItems, icon: FileText, color: "text-primary", bgColor: "bg-primary/10" },
    { label: tc("common:status.active"), value: stats.active, icon: CheckCircle, color: "text-success", bgColor: "bg-success/10" },
    { label: tc("common:status.inactive"), value: stats.completed, icon: XCircle, color: "text-foreground", bgColor: "bg-muted/50" },
  ];

  const handleFilterChange = (field: keyof Filters, value: string | Date) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const resetFilters = () => {
    setFilters({ startDate: new Date(), endDate: new Date(), turretName: "" });
    setCurrentPage(1);
    setPageSize(10);
  };

  const handleExportToExcel = () => {
    try {
      if (filteredData.length === 0) {
        toast.error("No data available to export");
        return;
      }
      const exportData = filteredData.map((item) => ({
        turretName: item.turretName,
        loginTime: formatArrayDateForExport(item.loginTime),
        logoutTime: formatArrayDateForExport(item.logoutTime),
        loginState: item.loginState,
        logoutState: item.logoutState,
        sessionDuration: item.sessionDuration,
        status: item.status,
      }));
      exportToExcel(exportData, "Login_Logout_Audit_Report", "Sessions");
      toast.success(`Exported ${filteredData.length} records to Excel`);
    } catch (error) {
      console.error("Failed to export data:", error);
      toast.error("Failed to export data to Excel");
    }
  };

  const formatTime = (timeArray: number[] | null): string => {
    if (!timeArray || timeArray.length < 6) return "N/A";
    const [year, month, day, hour, minute, second] = timeArray;
    const date = new Date(year, month - 1, day, hour, minute, second);
    return format(date, "MMM dd, yyyy HH:mm:ss");
  };

  const getStatusVariant = (status: string | null | undefined): "default" | "secondary" | "destructive" | "outline" => {
    switch ((status ?? "").toLowerCase()) {
      case "active": return "default";
      case "completed": return "secondary";
      default: return "outline";
    }
  };

  const getStateVariant = (state: string | null | undefined): "default" | "secondary" | "destructive" | "outline" => {
    switch ((state ?? "").toLowerCase()) {
      case "login": return "default";
      case "logout": return "destructive";
      case "n/a": return "outline";
      default: return "secondary";
    }
  };

  if (initialLoad && isLoading) {
    return <ReportSkeleton />;
  }

  return (
    <div className="p-6 space-y-5">
      {/* Compact Stats Header */}
      <PageStatsHeader
        title={tc("reports:pages.loginLogoutAudit.title")}
        titleIcon={<LogIn className="w-4 h-4 text-primary" />}
        chart1={{
          title: tc("common:labels.status"),
          icon: <TrendingUp className="w-3 h-3 text-primary" />,
          data: statusChartData,
        }}
        chart2={{
          title: tc("reports:filters.turretName"),
          icon: <Users className="w-3 h-3 text-primary" />,
          data: turretChartData,
        }}
        stats={headerStats}
        controls={
          <>
            {isLoading && !initialLoad && (
              <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportToExcel}
              className="h-7 text-xs border-border/50 text-foreground hover:text-foreground"
              disabled={isLoading}
            >
              <FileText className="h-3 w-3 mr-1" />
              {tc("reports:export.button")}
            </Button>
          </>
        }
      />

      {/* Filters */}
      <div className="p-3 rounded-lg bg-card border border-border/30">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Label className="text-muted-foreground text-xs whitespace-nowrap">{tc("reports:filters.startDate")}</Label>
            <Popover open={startDateOpen} onOpenChange={setStartDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "w-[140px] h-8 justify-start text-left text-xs font-normal",
                    !filters.startDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-1.5 h-3.5 w-3.5" />
                  {filters.startDate ? format(filters.startDate, "MMM dd, yyyy") : "Start date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={filters.startDate}
                  onSelect={(date) => {
                    if (date) {
                      handleFilterChange("startDate", date);
                      setStartDateOpen(false);
                    }
                  }}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex items-center gap-1.5">
            <Label className="text-muted-foreground text-xs whitespace-nowrap">{tc("reports:filters.to")}</Label>
            <Popover open={endDateOpen} onOpenChange={setEndDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "w-[140px] h-8 justify-start text-left text-xs font-normal",
                    !filters.endDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-1.5 h-3.5 w-3.5" />
                  {filters.endDate ? format(filters.endDate, "MMM dd, yyyy") : "End date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={filters.endDate}
                  onSelect={(date) => {
                    if (date) {
                      handleFilterChange("endDate", date);
                      setEndDateOpen(false);
                    }
                  }}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="h-5 w-px bg-border/50 hidden sm:block" />

          <Input
            placeholder={tc("reports:filters.searchTurret")}
            value={filters.turretName}
            onChange={(e) => handleFilterChange("turretName", e.target.value)}
            className="w-[160px] h-8 text-xs"
          />

          <Button
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            className="h-8 text-xs gap-1 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" />
            {tc("common:actions.reset")}
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border/30 overflow-hidden bg-card/50">
        <Table>
          <TableHeader>
            <TableRow className="border-border/30 hover:bg-transparent">
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("reports:columns.turretName")}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("reports:columns.loginTime")}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("reports:columns.logoutTime")}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("reports:columns.loginState")}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("reports:columns.logoutState")}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("reports:columns.duration")}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc("reports:columns.status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-foreground">
                  {totalItems === 0
                    ? tc("reports:noSessionData")
                    : tc("reports:noMatchFilters")}
                </TableCell>
              </TableRow>
            ) : (
              filteredData.map((session) => (
                <TableRow key={session.id} className="border-border/30 hover:bg-secondary/30">
                  <TableCell className="font-semibold text-foreground">{session.turretName}</TableCell>
                  <TableCell className="font-semibold text-sm text-foreground">{formatTime(session.loginTime)}</TableCell>
                  <TableCell className="font-semibold text-sm text-foreground">{formatTime(session.logoutTime)}</TableCell>
                  <TableCell>
                    <Badge variant={getStateVariant(session.loginState)}>
                      {session.loginState}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStateVariant(session.logoutState)}>
                      {session.logoutState}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-semibold text-sm text-foreground">{session.sessionDuration}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(session.status)}>
                      {session.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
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

export default LoginLogoutAuditReport;
