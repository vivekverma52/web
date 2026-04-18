import { useState, useEffect, useMemo } from "react";
import { Radio, RotateCcw, TrendingUp, Users, FileText, Server, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

interface TurretDisconnectData {
  callId: string;
  createdOn: string;
  turretName: string;
  lineNo: string;
  partyNumber: string;
}

const TurretDisconnectReport = () => {
  const { t: tc } = useTranslation();

  const [allData, setAllData] = useState<TurretDisconnectData[]>([]);
  const [filteredData, setFilteredData] = useState<TurretDisconnectData[]>([]);
  const todayStr = new Date().toISOString().split("T")[0];
  const [filters, setFilters] = useState({
    startDate: todayStr,
    endDate: todayStr,
    turretName: "",
    lineNo: "",
    partyNumber: "",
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
      const data = await apiFetch<TurretDisconnectData[]>(ENDPOINTS.TURRET_DISCONNECT);
      setAllData(data);
      setFilteredData(data);
    } catch (error) {
      console.error("Failed to fetch turret disconnect data:", error);
      toast.error("Failed to fetch turret disconnect data");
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

    if (f.turretName) {
      result = result.filter((item) =>
        item.turretName?.toLowerCase().includes(f.turretName.toLowerCase())
      );
    }

    if (f.lineNo) {
      result = result.filter((item) =>
        item.lineNo?.toLowerCase().includes(f.lineNo.toLowerCase())
      );
    }

    if (f.partyNumber) {
      result = result.filter((item) =>
        item.partyNumber?.toLowerCase().includes(f.partyNumber.toLowerCase())
      );
    }

    setFilteredData(result);
  };

  // Calculate stats
  const stats = useMemo(() => {
    const turretCounts: Record<string, number> = {};
    const lineCounts: Record<string, number> = {};
    filteredData.forEach(d => {
      turretCounts[d.turretName] = (turretCounts[d.turretName] || 0) + 1;
      lineCounts[d.lineNo] = (lineCounts[d.lineNo] || 0) + 1;
    });
    const uniqueTurrets = Object.keys(turretCounts).length;
    const uniqueLines = Object.keys(lineCounts).length;
    return { uniqueTurrets, uniqueLines, turretCounts };
  }, [filteredData]);

  // Chart data - by turret - lighter colors with 60% opacity
  const turretChartData = useMemo(() => {
    const colors = ["hsla(38, 92%, 55%, 0.6)", "hsla(0, 84%, 55%, 0.5)", "hsla(180, 100%, 45%, 0.6)", "hsla(142, 76%, 45%, 0.6)"];
    return Object.entries(stats.turretCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, value], i) => ({
        name: name.length > 8 ? name.slice(0, 8) + "..." : name,
        value,
        fill: colors[i % colors.length],
      }));
  }, [stats.turretCounts]);

  // Chart data - by time - lighter colors with 60% opacity
  const timeChartData = useMemo(() => {
    const days: Record<string, number> = {};
    filteredData.forEach(d => {
      const date = d.createdOn ? new Date(d.createdOn).toISOString().split("T")[0] : "Unknown";
      days[date] = (days[date] || 0) + 1;
    });
    const colors = ["hsla(180, 100%, 45%, 0.6)", "hsla(38, 92%, 55%, 0.6)", "hsla(0, 84%, 55%, 0.5)", "hsla(142, 76%, 45%, 0.6)"];
    return Object.entries(days).slice(-5).map(([name, value], i) => ({
      name: name.slice(5),
      value,
      fill: colors[i % colors.length],
    }));
  }, [filteredData]);

  // Header stats
  const headerStats = [
    { label: tc('common:labels.total'), value: filteredData.length, icon: FileText, color: "text-warning", bgColor: "bg-warning/10" },
    { label: tc('reports:stats.turrets'), value: stats.uniqueTurrets, icon: Server, color: "text-primary", bgColor: "bg-primary/10" },
    { label: tc('reports:stats.lines'), value: stats.uniqueLines, icon: Layers, color: "text-foreground", bgColor: "bg-muted/50" },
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
      turretName: "",
      lineNo: "",
      partyNumber: "",
    });
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const handleExportToExcel = () => {
    try {
      if (filteredData.length === 0) {
        toast.error("No data available to export");
        return;
      }

      // Format data for export
      const exportData = formatDataForExport(filteredData, ['createdOn']);

      // Export to Excel
      exportToExcel(exportData, "Turret_Disconnect_Report", "Disconnect Data");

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
        title={tc('reports:pages.turretDisconnect.title')}
        titleIcon={<Radio className="w-4 h-4 text-warning" />}
        chart1={{
          title: tc('reports:charts.byTurret'),
          icon: <Users className="w-3 h-3 text-warning" />,
          data: turretChartData,
        }}
        chart2={{
          title: tc('reports:charts.timeline'),
          icon: <TrendingUp className="w-3 h-3 text-warning" />,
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
            {tc('reports:export.button')}
          </Button>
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
            <Label className="text-foreground text-[10px]">{tc('reports:filters.lineNo')}</Label>
            <Input
              name="lineNo"
               placeholder={tc('common:labels.all')}
              value={filters.lineNo}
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
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('reports:columns.timestamp')}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('reports:columns.turretName')}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('reports:columns.lineNo')}</TableHead>
              <TableHead className="font-display text-xs uppercase tracking-wider text-primary">{tc('reports:columns.partyNumber')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.length > 0 ? (
              paginatedData.map((item, index) => (
                <TableRow key={item.callId || index} className="border-border/30 hover:bg-secondary/30">
                  <TableCell className="font-semibold text-sm text-foreground">{item.createdOn}</TableCell>
                  <TableCell className="font-semibold text-foreground">{item.turretName || "N/A"}</TableCell>
                  <TableCell className="font-semibold text-foreground">{item.lineNo || "N/A"}</TableCell>
                  <TableCell className="font-semibold text-sm text-foreground">{item.partyNumber || "N/A"}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-foreground">
                  {tc('reports:noData')}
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

export default TurretDisconnectReport;
