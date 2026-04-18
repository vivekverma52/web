import { useState, useEffect, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { FileAudio, RotateCcw, FileText, Phone, PhoneCall, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ReportSkeleton from "@/components/skeletons/ReportSkeleton";
import TablePagination from "@/components/TablePagination";
import { PageStatsHeader } from "@/components/PageStatsHeader";
import { useDebounce } from "@/hooks/useDebounce";
import { apiFetch, ENDPOINTS } from "@/lib/api";
import { downloadCSV } from "@/lib/excelExport";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface AuditData {
  callId: string;
  turretName: string;
  callDuration: number | null;
  systemName: string;
  callDirection: string | null;
  contactName: string | null;
  partyName: string | null;
  lineName: string;
  startTime: string;
  endTime: string | null;
  partyNumber: string;
}

interface PaginatedResponse {
  content: AuditData[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

const AuditReport = () => {
  const { t: tc } = useTranslation();
  const [data, setData] = useState<AuditData[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const todayStr = new Date().toISOString().split("T")[0];
  const [filters, setFilters] = useState({
    startDate: todayStr,
    endDate: todayStr,
    turretName: "",
    lineName: "",
    partyNumber: "",
  });
  const [loading, setLoading] = useState(true);
  const [initialLoad, setInitialLoad] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const debouncedFilters = useDebounce(filters, 300);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: (currentPage - 1).toString(),
        size: pageSize.toString(),
        sortBy: "startTime",
        sortDirection: "desc",
      });

      if (debouncedFilters.startDate) params.append("startDate", debouncedFilters.startDate);
      if (debouncedFilters.endDate) params.append("endDate", debouncedFilters.endDate);
      if (debouncedFilters.turretName) params.append("turretName", debouncedFilters.turretName);
      if (debouncedFilters.lineName) params.append("lineName", debouncedFilters.lineName);
      if (debouncedFilters.partyNumber) params.append("partyNumber", debouncedFilters.partyNumber);

      const response = await apiFetch<PaginatedResponse>(
        `${ENDPOINTS.CALL_AUDIT}?${params.toString()}`
      );

      setData(response.content || []);
      setTotalElements(response.totalElements || 0);
    } catch (error) {
      console.error("Failed to fetch audit data:", error);
      toast.error("Failed to fetch audit data");
      setData([]);
      setTotalElements(0);
    } finally {
      setLoading(false);
      setInitialLoad(false);
    }
  }, [currentPage, pageSize, debouncedFilters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const stats = useMemo(() => {
    const withDuration = data.filter(d => d.callDuration !== null && d.callDuration > 0).length;
    const completed = data.filter(d => d.endTime !== null).length;
    const avgDuration = data.reduce((sum, d) => sum + (d.callDuration || 0), 0) /
      (data.filter(d => d.callDuration !== null).length || 1);
    return { withDuration, completed, avgDuration: Math.round(avgDuration) };
  }, [data]);

  const durationChartData = useMemo(() => [
    { name: "With Duration", value: stats.withDuration, fill: "hsla(142, 76%, 45%, 0.6)" },
    { name: "No Duration", value: data.length - stats.withDuration, fill: "hsla(220, 10%, 60%, 0.5)" },
  ], [stats, data]);

  const completionChartData = useMemo(() => [
    { name: "Completed", value: stats.completed, fill: "hsla(142, 76%, 45%, 0.6)" },
    { name: "No End Time", value: data.length - stats.completed, fill: "hsla(0, 84%, 55%, 0.5)" },
  ], [stats, data]);

  const headerStats = [
    { label: tc('common:labels.total'), value: totalElements.toLocaleString(), icon: FileText, color: "text-primary", bgColor: "bg-primary/10" },
    { label: "Completed", value: stats.completed, icon: PhoneCall, color: "text-success", bgColor: "bg-success/10" },
    { label: "With Duration", value: stats.withDuration, icon: Clock, color: "text-primary", bgColor: "bg-primary/10" },
    { label: "Avg Duration (s)", value: stats.avgDuration, icon: Phone, color: "text-muted-foreground", bgColor: "bg-muted/50" },
  ];

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const handlePageSizeChange = useCallback((size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  const handleFilterChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setCurrentPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({ startDate: new Date().toISOString().split("T")[0], endDate: new Date().toISOString().split("T")[0], turretName: "", lineName: "", partyNumber: "" });
    setCurrentPage(1);
  }, []);

  const handleExportToExcel = useCallback(async () => {
    try {
      const baseParams = new URLSearchParams({ sortBy: "startTime", sortDirection: "desc" });

      if (debouncedFilters.startDate) baseParams.append("startDate", debouncedFilters.startDate);
      if (debouncedFilters.endDate) baseParams.append("endDate", debouncedFilters.endDate);
      if (debouncedFilters.turretName) baseParams.append("turretName", debouncedFilters.turretName);
      if (debouncedFilters.lineName) baseParams.append("lineName", debouncedFilters.lineName);
      if (debouncedFilters.partyNumber) baseParams.append("partyNumber", debouncedFilters.partyNumber);

      const exportPageSize = 2000;
      const firstPageParams = new URLSearchParams(baseParams);
      firstPageParams.set("page", "0");
      firstPageParams.set("size", exportPageSize.toString());

      const firstResponse = await apiFetch<PaginatedResponse>(
        `${ENDPOINTS.CALL_AUDIT}?${firstPageParams.toString()}`
      );

      const allData: AuditData[] = [...(firstResponse.content || [])];

      for (let page = 1; page < firstResponse.totalPages; page++) {
        const pageParams = new URLSearchParams(baseParams);
        pageParams.set("page", page.toString());
        pageParams.set("size", exportPageSize.toString());
        const pageResponse = await apiFetch<PaginatedResponse>(
          `${ENDPOINTS.CALL_AUDIT}?${pageParams.toString()}`
        );
        allData.push(...(pageResponse.content || []));
      }

      if (allData.length === 0) {
        toast.error("No data available to export");
        return;
      }

      const auditColumns = [
        { header: "Turret Name",       accessor: "turretName"     as keyof AuditData },
        { header: "Start Time",        accessor: "startTime"      as keyof AuditData },
        { header: "End Time",          accessor: "endTime"        as keyof AuditData },
        { header: "Call Duration (s)", accessor: "callDuration"   as keyof AuditData },
        { header: "Call Direction",    accessor: "callDirection"  as keyof AuditData },
        { header: "Line Name",         accessor: "lineName"       as keyof AuditData },
        { header: "Party Number",      accessor: "partyNumber"    as keyof AuditData },
      ];
      downloadCSV(allData, auditColumns, "Call_Audit_Report");
      toast.success(`Exported ${allData.length} records to Excel`);
    } catch (error) {
      console.error("Failed to export data:", error);
      toast.error("Failed to export data to Excel");
    }
  }, [debouncedFilters]);

  if (initialLoad && loading) {
    return <ReportSkeleton columns={8} filterCount={5} />;
  }

  return (
    <div className="p-6 space-y-5">
      <PageStatsHeader
        title={tc('reports:pages.callAudit.title')}
        titleIcon={<FileAudio className="w-4 h-4 text-primary" />}
        chart1={{
          title: "Call Duration",
          icon: <Clock className="w-3 h-3 text-primary" />,
          data: durationChartData,
        }}
        chart2={{
          title: "Completion",
          icon: <PhoneCall className="w-3 h-3 text-primary" />,
          data: completionChartData,
        }}
        stats={headerStats}
        controls={
          <>
            {loading && !initialLoad && (
              <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportToExcel}
              className="h-7 text-[10px] border-border/50 text-foreground hover:text-foreground"
              disabled={loading}
            >
              <FileText className="h-3 w-3 mr-1" />
              {tc('reports:export.button')}
            </Button>
          </>
        }
      />

      {/* Filters */}
      <div className="p-3 rounded-lg bg-card border border-border/30">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="space-y-1">
            <Label className="text-foreground text-[10px]">{tc('reports:filters.startDate')}</Label>
            <Input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
              className="h-7 text-[10px] bg-secondary/50 border-border/50 focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-foreground text-[10px]">{tc('reports:filters.endDate')}</Label>
            <Input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
              className="h-7 text-[10px] bg-secondary/50 border-border/50 focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-foreground text-[10px]">{tc('reports:filters.turretName')}</Label>
            <Input
              name="turretName"
              placeholder={tc('common:labels.all')}
              value={filters.turretName}
              onChange={handleFilterChange}
              className="h-7 text-[10px] bg-secondary/50 border-border/50 focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-foreground text-[10px]">{tc('reports:filters.lineName')}</Label>
            <Input
              name="lineName"
              placeholder={tc('common:labels.all')}
              value={filters.lineName}
              onChange={handleFilterChange}
              className="h-7 text-[10px] bg-secondary/50 border-border/50 focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-foreground text-[10px]">{tc('reports:filters.partyNumber')}</Label>
            <Input
              name="partyNumber"
              placeholder={tc('common:labels.all')}
              value={filters.partyNumber}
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
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('reports:columns.turretName')}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">Start Time</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">End Time</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">Call Duration (s)</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">Call Direction</TableHead>
              {/* <TableHead className="font-display text-xs uppercase tracking-wider text-primary">Contact Name</TableHead> */}
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('reports:columns.lineName')}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('reports:columns.partyNumber')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length > 0 ? (
              data.map((item, index) => (
                <TableRow key={item.callId || `row-${index}`} className="border-border/30 hover:bg-secondary/30">
                  <TableCell className="font-semibold text-foreground">{item.turretName || "N/A"}</TableCell>
                  <TableCell className="text-sm text-foreground">{item.startTime || "N/A"}</TableCell>
                  <TableCell className="text-sm text-foreground">{item.endTime || "N/A"}</TableCell>
                  <TableCell className="text-sm text-foreground">{item.callDuration ?? "N/A"}</TableCell>
                  <TableCell className="text-sm text-foreground">{item.callDirection || "N/A"}</TableCell>
                  {/* <TableCell className="text-sm text-foreground">{item.contactName || "N/A"}</TableCell> */}
                  <TableCell className="text-sm text-foreground">{item.lineName || "N/A"}</TableCell>
                  <TableCell className="text-sm text-foreground">{item.partyNumber || "N/A"}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-foreground">
                  {loading ? tc('common:status.loading') : tc('reports:noData')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <TablePagination
          currentPage={currentPage}
          totalItems={totalElements}
          pageSize={pageSize}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>
    </div>
  );
};

export default AuditReport;
