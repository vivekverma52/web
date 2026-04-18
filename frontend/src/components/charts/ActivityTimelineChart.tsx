import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, parseISO, isValid } from "date-fns";

interface ActivityTimelineChartProps {
  title: string;
  data: unknown[];
  icon?: React.ReactNode;
  dateField?: string;
}

const ActivityTimelineChart = ({ title, data, icon, dateField = "timestamp" }: ActivityTimelineChartProps) => {
  const chartData = useMemo(() => {
    const grouped: Record<string, number> = {};
    
    data.forEach((item) => {
      const dateValue = (item as Record<string, unknown>)[dateField] as string;
      if (!dateValue) return;
      
      try {
        let date: Date;
        if (typeof dateValue === "string") {
          // Handle different date formats
          if (dateValue.includes("T")) {
            date = parseISO(dateValue);
          } else if (dateValue.includes(" ")) {
            date = new Date(dateValue);
          } else {
            date = new Date(dateValue);
          }
        } else {
          date = new Date(dateValue);
        }
        
        if (!isValid(date)) return;
        
        const dateKey = format(date, "yyyy-MM-dd");
        grouped[dateKey] = (grouped[dateKey] || 0) + 1;
      } catch {
        // Skip invalid dates
      }
    });
    
    return Object.entries(grouped)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14); // Last 14 days
  }, [data, dateField]);

  if (chartData.length === 0) {
    return (
      <Card className="border-border/30 bg-card/50 h-[220px] flex flex-col">
        <CardHeader className="pb-0 px-3 pt-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            {icon}
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex items-center justify-center px-3 py-2">
          <p className="text-foreground text-sm">No timeline data available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/30 bg-card/50 h-[220px] flex flex-col">
      <CardHeader className="pb-0 px-3 pt-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 px-3 py-2 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorActivity" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
            <XAxis
              dataKey="date"
              tick={{ fill: "hsl(var(--foreground))", fontSize: 14, fontWeight: 600 }}
              tickFormatter={(value) => format(new Date(value), "MM/dd")}
              axisLine={{ stroke: "hsl(var(--border))" }}
            />
            <YAxis
              tick={{ fill: "hsl(var(--foreground))", fontSize: 14, fontWeight: 600 }}
              axisLine={{ stroke: "hsl(var(--border))" }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                fontSize: "14px",
                fontWeight: 600,
                color: "hsl(var(--foreground))",
              }}
              labelFormatter={(value) => format(new Date(value), "MMM dd, yyyy")}
              formatter={(value: number) => [value, "Records"]}
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="hsl(var(--primary))"
              fillOpacity={1}
              fill="url(#colorActivity)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default ActivityTimelineChart;
