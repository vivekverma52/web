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
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart3,
  PieChartIcon,
  LineChartIcon,
  AreaChartIcon,
  Circle,
  LucideIcon,
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTranslation } from "react-i18next";

export interface StatItem {
  label: string;
  value: number | string;
  icon: LucideIcon;
  color: string;
  bgColor: string;
}

export interface ChartDataItem {
  name: string;
  value: number;
  fill: string;
}

interface ChartConfig {
  title: string;
  icon: React.ReactNode;
  data: ChartDataItem[];
}

interface PageStatsHeaderProps {
  title: string;
  titleIcon: React.ReactNode;
  chart1: ChartConfig;
  chart2?: ChartConfig;
  stats: StatItem[];
  controls?: React.ReactNode;
}

type ChartType = "bar" | "pie" | "line" | "area" | "donut";

export function PageStatsHeader({
  title,
  titleIcon,
  chart1,
  chart2,
  stats,
  controls,
}: PageStatsHeaderProps) {
  const { t } = useTranslation();
  const [chartType1, setChartType1] = useState<ChartType>("bar");
  const [chartType2, setChartType2] = useState<ChartType>("bar");

  const CHART_OPTIONS: { value: ChartType; label: string; icon: React.ReactNode }[] = [
    { value: "bar", label: t("common:charts.barChart"), icon: <BarChart3 className="w-4 h-4" /> },
    { value: "pie", label: t("common:charts.pieChart"), icon: <PieChartIcon className="w-4 h-4" /> },
    { value: "line", label: t("common:charts.lineChart"), icon: <LineChartIcon className="w-4 h-4" /> },
    { value: "area", label: t("common:charts.areaChart"), icon: <AreaChartIcon className="w-4 h-4" /> },
    { value: "donut", label: t("common:charts.donutChart"), icon: <Circle className="w-4 h-4" /> },
  ];

  const pieData1 = useMemo(() => chart1.data.filter((item) => item.value > 0), [chart1.data]);
  const pieData2 = useMemo(() => chart2?.data.filter((item) => item.value > 0) || [], [chart2?.data]);

  const renderChart = (selectedChartType: ChartType, data: ChartDataItem[], pieData: ChartDataItem[]) => {
    const hasData = pieData.length > 0;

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
              <Line type="monotone" dataKey="value" stroke="hsla(180, 100%, 45%, 0.7)" strokeWidth={2} dot={{ fill: "hsla(180, 100%, 45%, 0.7)", strokeWidth: 2, r: 4 }} />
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
              <Area type="monotone" dataKey="value" stroke="hsla(180, 100%, 45%, 0.7)" fill="hsla(180, 100%, 45%, 0.5)" fillOpacity={0.3} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        );

      case "pie":
        return hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" outerRadius={45} paddingAngle={2} dataKey="value">
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "14px", fontWeight: 600, color: "hsl(var(--foreground))" }} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-foreground text-xs">{t("common:charts.noData")}</div>
        );

      case "donut":
        return hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={30} outerRadius={45} paddingAngle={2} dataKey="value">
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "14px", fontWeight: 600, color: "hsl(var(--foreground))" }} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-foreground text-xs">{t("common:charts.noData")}</div>
        );

      default:
        return null;
    }
  };

  return (
    <Card className="border-border/30 bg-card/50 h-[220px] flex flex-col">
      <CardHeader className="pb-0 px-2 pt-1.5">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-display flex items-center gap-1.5">
            {titleIcon}
            {title}
          </CardTitle>
          {controls && <div className="flex items-center gap-2">{controls}</div>}
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex py-0.5 px-1.5 gap-1.5">
        {/* Chart 1 */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-1 mb-1 mt-1">
            <div className="flex items-center gap-1">
              {chart1.icon}
              <span className="text-[9px] text-foreground font-medium">{chart1.title}</span>
            </div>
            <Select value={chartType1} onValueChange={(value: ChartType) => setChartType1(value)}>
              <SelectTrigger className="w-[90px] h-6 text-[9px] border border-primary/50 focus:border-primary rounded-md bg-background">
                <SelectValue placeholder={t("common:charts.barChart")} />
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
          <div className="flex-1 min-h-0">{renderChart(chartType1, chart1.data, pieData1)}</div>
        </div>

        {/* Chart 2 (optional) */}
        {chart2 && (
          <div className="flex-1 flex flex-col min-w-0">
            <div className="flex items-center justify-between gap-1 mb-1 mt-1">
              <div className="flex items-center gap-1">
                {chart2.icon}
                <span className="text-[9px] text-foreground font-medium">{chart2.title}</span>
              </div>
              <Select value={chartType2} onValueChange={(value: ChartType) => setChartType2(value)}>
                <SelectTrigger className="w-[90px] h-6 text-[9px] border border-primary/50 focus:border-primary rounded-md bg-background">
                  <SelectValue placeholder={t("common:charts.barChart")} />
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
            <div className="flex-1 min-h-0">{renderChart(chartType2, chart2.data, pieData2)}</div>
          </div>
        )}

        {/* Stats Column */}
        <div className={`flex flex-col justify-between ${stats.length <= 4 ? 'w-[100px]' : 'w-[110px]'} shrink-0 h-full`}>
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

