import React, { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
  RadialBarChart,
  RadialBar,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  PhoneCall,
  Phone,
  TrendingUp,
  BarChart3,
  PieChartIcon,
  LineChartIcon,
  AreaChartIcon,
  Circle,
  Users,
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDashboardSummary } from "@/hooks/useTopDealers";
import { PhoneIncoming, PhoneOutgoing, PhoneMissed } from "lucide-react";
import { useTranslation } from "react-i18next";

interface CallStatsChartProps {
  conversationCount: number;
  ringingCount: number;
  holdCount: number;
  idleCount: number;
  statusControls?: React.ReactNode;
}

type ChartType = "bar" | "pie" | "line" | "area" | "donut" | "radial";
type ChartDatum = { name: string; value: number; fill: string };

// Lighter colors for charts (60% opacity)
const COLORS = {
  conversation: "hsla(142, 76%, 45%, 0.6)",  // Light green
  ringing: "hsla(38, 92%, 55%, 0.6)",        // Light amber/warning
  hold: "hsla(180, 100%, 45%, 0.6)",         // Light cyan/primary
  idle: "hsla(220, 10%, 60%, 0.5)",          // Light gray
};

// Lighter dealer colors (60% opacity)
const DEALER_COLORS = [
  "hsla(180, 100%, 45%, 0.6)",   // Light cyan
  "hsla(142, 76%, 45%, 0.6)",    // Light green
  "hsla(38, 92%, 55%, 0.6)",     // Light amber
  "hsla(0, 84%, 55%, 0.5)",      // Light red
  "hsla(260, 60%, 55%, 0.6)",    // Light purple
];

export function CallStatsChart({
  conversationCount,
  ringingCount,
  holdCount,
  idleCount,
  statusControls,
}: CallStatsChartProps) {
  const { t } = useTranslation();
  const { t: tc } = useTranslation();
  const [chartType1, setChartType1] = useState<ChartType>("bar");
  const [chartType2, setChartType2] = useState<ChartType>("bar");
  const [chartType3, setChartType3] = useState<ChartType>("bar");

  const { data: dashboardData } = useDashboardSummary();
  const todaySummary = dashboardData?.todaySummary;

  const CHART_OPTIONS: { value: ChartType; label: string; icon: React.ReactNode }[] = [
    { value: "bar", label: tc("common:charts.barChart"), icon: <BarChart3 className="w-4 h-4" /> },
    { value: "pie", label: tc("common:charts.pieChart"), icon: <PieChartIcon className="w-4 h-4" /> },
    { value: "line", label: tc("common:charts.lineChart"), icon: <LineChartIcon className="w-4 h-4" /> },
    { value: "area", label: tc("common:charts.areaChart"), icon: <AreaChartIcon className="w-4 h-4" /> },
    { value: "donut", label: tc("common:charts.donutChart"), icon: <Circle className="w-4 h-4" /> },
    { value: "radial", label: tc("common:charts.radialChart"), icon: <Circle className="w-4 h-4" /> },
  ];

  const chartData = useMemo<ChartDatum[]>(
    () => [
      { name: t("dashboard:callStates.active"), value: conversationCount, fill: COLORS.conversation },
      { name: t("dashboard:callStates.ringing"), value: ringingCount, fill: COLORS.ringing },
      { name: t("dashboard:callStates.hold"), value: holdCount, fill: COLORS.hold },
      { name: t("dashboard:callStates.idle"), value: idleCount, fill: COLORS.idle },
    ],
    [conversationCount, ringingCount, holdCount, idleCount, t],
  );

  const pieData = useMemo<ChartDatum[]>(() => chartData.filter((item) => item.value > 0), [chartData]);

  // Top dealers chart data
  const dealersChartData = useMemo<ChartDatum[]>(
    () =>
      (dashboardData?.topDealers || []).map((dealer, index) => ({
        name: dealer.dealerName.length > 10 ? dealer.dealerName.slice(0, 10) + "..." : dealer.dealerName,
        value: dealer.totalCalls,
        fill: DEALER_COLORS[index % DEALER_COLORS.length],
      })),
    [dashboardData?.topDealers],
  );

  const dealersPieData = useMemo<ChartDatum[]>(() => dealersChartData.filter((item) => item.value > 0), [dealersChartData]);

  // Today's summary chart data
  const todaySummaryChartData = useMemo<ChartDatum[]>(
    () => [
      { name: t("dashboard:callStates.incoming"), value: todaySummary?.incomingCalls || 0, fill: "hsla(142, 76%, 45%, 0.6)" },
      { name: t("dashboard:callStates.outgoing"), value: todaySummary?.outgoingCalls || 0, fill: "hsla(180, 100%, 45%, 0.6)" },
      { name: t("dashboard:stats.missed"), value: todaySummary?.missedCalls || 0, fill: "hsla(0, 84%, 55%, 0.5)" },
    ],
    [todaySummary, t],
  );

  const todaySummaryPieData = useMemo<ChartDatum[]>(() => todaySummaryChartData.filter((item) => item.value > 0), [todaySummaryChartData]);

  const stats = [
    {
      label: t("dashboard:stats.totalToday"),
      value: todaySummary?.totalCalls || 0,
      icon: PhoneCall,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    { label: t("dashboard:stats.incoming"), value: todaySummary?.incomingCalls || 0, icon: PhoneIncoming, color: "text-success", bgColor: "bg-success/10" },
    { label: t("dashboard:stats.outgoing"), value: todaySummary?.outgoingCalls || 0, icon: PhoneOutgoing, color: "text-cyan-500", bgColor: "bg-cyan-500/10" },
    { label: t("dashboard:stats.missed"), value: todaySummary?.missedCalls || 0, icon: PhoneMissed, color: "text-destructive", bgColor: "bg-destructive/10" },
  ];

  const renderChart = (selectedChartType: ChartType, data: ChartDatum[], pie: ChartDatum[]) => {
    const hasData = pie.length > 0;

    switch (selectedChartType) {
      case "bar":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis dataKey="name" tick={{ fill: "hsl(var(--foreground))", fontSize: 14, fontWeight: 600 }} axisLine={{ stroke: "hsl(var(--border))" }} />
              <YAxis tick={{ fill: "hsl(var(--foreground))", fontSize: 14, fontWeight: 600 }} axisLine={{ stroke: "hsl(var(--border))" }} allowDecimals={false} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "14px", fontWeight: 600, color: "hsl(var(--foreground))" }} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );

      case "line":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis dataKey="name" tick={{ fill: "hsl(var(--foreground))", fontSize: 14, fontWeight: 600 }} axisLine={{ stroke: "hsl(var(--border))" }} />
              <YAxis tick={{ fill: "hsl(var(--foreground))", fontSize: 14, fontWeight: 600 }} axisLine={{ stroke: "hsl(var(--border))" }} allowDecimals={false} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "14px", fontWeight: 600, color: "hsl(var(--foreground))" }} />
              <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        );

      case "area":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis dataKey="name" tick={{ fill: "hsl(var(--foreground))", fontSize: 14, fontWeight: 600 }} axisLine={{ stroke: "hsl(var(--border))" }} />
              <YAxis tick={{ fill: "hsl(var(--foreground))", fontSize: 14, fontWeight: 600 }} axisLine={{ stroke: "hsl(var(--border))" }} allowDecimals={false} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "14px", fontWeight: 600, color: "hsl(var(--foreground))" }} />
              <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        );

      case "pie":
        return hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pie} cx="50%" cy="50%" outerRadius={45} paddingAngle={2} dataKey="value">
                {pie.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "14px", fontWeight: 600, color: "hsl(var(--foreground))" }} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-foreground text-xs">{tc("common:charts.noData")}</div>
        );

      case "donut":
        return hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pie} cx="50%" cy="50%" innerRadius={30} outerRadius={45} paddingAngle={2} dataKey="value">
                {pie.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "14px", fontWeight: 600, color: "hsl(var(--foreground))" }} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-foreground text-xs">{tc("common:charts.noData")}</div>
        );

      case "radial": {
        const radialData = data.map((item) => ({ ...item }));
        return hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart cx="50%" cy="50%" innerRadius="20%" outerRadius="80%" data={radialData} startAngle={90} endAngle={-270}>
              <RadialBar dataKey="value" cornerRadius={4} background={{ fill: "hsl(var(--muted))" }} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "14px", fontWeight: 600, color: "hsl(var(--foreground))" }} />
            </RadialBarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-foreground text-xs">{tc("common:charts.noData")}</div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <Card className="border-border/30 bg-card/50 h-[220px] flex flex-col">
      <CardHeader className="pb-0 px-2 pt-1.5">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-display flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-primary" />
            {t("dashboard:charts.callStatistics")}
          </CardTitle>
          {statusControls && <div className="flex items-center">{statusControls}</div>}
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex py-0.5 px-1.5 gap-1.5">
        {/* Chart 1 - Call Statistics */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-1 mb-1 mt-1">
            <div className="flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-primary" />
              <span className="text-[9px] text-foreground font-semibold">{t("dashboard:charts.callStats")}</span>
            </div>
            <Select value={chartType1} onValueChange={(value: ChartType) => setChartType1(value)}>
              <SelectTrigger className="w-[90px] h-6 text-[9px] border border-primary/50 focus:border-primary rounded-md bg-background">
                <SelectValue placeholder={tc("common:charts.barChart")} />
              </SelectTrigger>
              <SelectContent className="bg-card border border-primary/50">
                {CHART_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value} className="text-xs">
                    <div className="flex items-center gap-1.5">{option.icon}{option.label}</div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1 min-h-0">{renderChart(chartType1, chartData, pieData)}</div>
        </div>

        {/* Chart 2 - Top Dealers */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-1 mb-1 mt-1">
            <div className="flex items-center gap-1">
              <Users className="w-3 h-3 text-primary" />
              <span className="text-[9px] text-foreground font-semibold">{t("dashboard:charts.topDealers")}</span>
            </div>
            <Select value={chartType2} onValueChange={(value: ChartType) => setChartType2(value)}>
              <SelectTrigger className="w-[90px] h-6 text-[9px] border border-primary/50 focus:border-primary rounded-md bg-background">
                <SelectValue placeholder={tc("common:charts.barChart")} />
              </SelectTrigger>
              <SelectContent className="bg-card border border-primary/50">
                {CHART_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value} className="text-xs">
                    <div className="flex items-center gap-1.5">{option.icon}{option.label}</div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1 min-h-0">{renderChart(chartType2, dealersChartData, dealersPieData)}</div>
        </div>

        {/* Chart 3 - Today's Summary */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-1 mb-1 mt-1">
            <div className="flex items-center gap-1">
              <Phone className="w-3 h-3 text-primary" />
              <span className="text-[9px] text-foreground font-semibold">{t("dashboard:charts.todaySummary")}</span>
            </div>
            <Select value={chartType3} onValueChange={(value: ChartType) => setChartType3(value)}>
              <SelectTrigger className="w-[90px] h-6 text-[9px] border border-primary/50 focus:border-primary rounded-md bg-background">
                <SelectValue placeholder={tc("common:charts.barChart")} />
              </SelectTrigger>
              <SelectContent className="bg-card border border-primary/50">
                {CHART_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value} className="text-xs">
                    <div className="flex items-center gap-1.5">{option.icon}{option.label}</div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1 min-h-0">{renderChart(chartType3, todaySummaryChartData, todaySummaryPieData)}</div>
        </div>

        {/* Stats Column */}
        <div className="flex flex-col justify-between w-[90px] shrink-0 h-full">
          {stats.map((stat) => (
            <div key={stat.label} className={`${stat.bgColor} rounded px-1.5 py-0.5 border border-border/30 flex items-center gap-1`}>
              <stat.icon className={`w-3 h-3 ${stat.color} shrink-0`} />
              <div className="flex-1 min-w-0 flex items-center justify-between">
                <span className="text-[8px] text-foreground truncate">{stat.label}</span>
                <p className={`text-xs font-bold font-mono ${stat.color}`}>{stat.value}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
