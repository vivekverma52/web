import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StateDistributionChartProps {
  title: string;
  data: unknown[];
  stateField: string;
  icon?: React.ReactNode;
  colorMap?: Record<string, string>;
}

const DEFAULT_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--success))",
  "hsl(var(--warning))",
  "hsl(var(--destructive))",
  "hsl(var(--accent))",
];

const StateDistributionChart = ({ 
  title, 
  data, 
  stateField, 
  icon,
  colorMap 
}: StateDistributionChartProps) => {
  const chartData = useMemo(() => {
    const grouped: Record<string, number> = {};
    
    (data as Record<string, unknown>[]).forEach((item) => {
      const state = (item[stateField] as string) || "Unknown";
      grouped[state] = (grouped[state] || 0) + 1;
    });
    
    return Object.entries(grouped)
      .map(([name, value], index) => ({
        name,
        value,
        color: colorMap?.[name] || DEFAULT_COLORS[index % DEFAULT_COLORS.length],
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6); // Top 6 states
  }, [data, stateField, colorMap]);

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
          <p className="text-foreground text-sm">No data available</p>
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
          <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
            <XAxis type="number" tick={{ fill: "hsl(var(--foreground))", fontSize: 14, fontWeight: 600 }} />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: "hsl(var(--foreground))", fontSize: 14, fontWeight: 600 }}
              width={80}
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
              formatter={(value: number) => [value, "Count"]}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default StateDistributionChart;
