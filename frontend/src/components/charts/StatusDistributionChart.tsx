import { useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StatusDistributionChartProps {
  title: string;
  data: { name: string; value: number; color: string }[];
  icon?: React.ReactNode;
}

const StatusDistributionChart = ({ title, data, icon }: StatusDistributionChartProps) => {
  const total = useMemo(() => data.reduce((acc, item) => acc + item.value, 0), [data]);

  if (total === 0) {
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
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={65}
              paddingAngle={2}
              dataKey="value"
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              labelLine={false}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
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
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default StatusDistributionChart;
