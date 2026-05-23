'use client';

import { Pie, PieChart, Cell, Label } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { formatCentsCompact } from '@/lib/money';
import type { CategorySlice } from '@/lib/dashboard/queries';

const palette = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--muted-foreground)'];

export function CategoryDonut({ data, monthLabel }: { data: CategorySlice[]; monthLabel: string }) {
  const total = data.reduce((s, d) => s + d.amount_cents, 0);
  const config: ChartConfig = Object.fromEntries(
    data.map((d, i) => [d.category_id ?? `other-${i}`, { label: d.name, color: palette[i % palette.length] }]),
  );

  const series = data.map((d, i) => ({
    name: d.name,
    value: d.amount_cents,
    fill: palette[i % palette.length],
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Where it goes</CardTitle>
        <CardDescription>{monthLabel}</CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-12">No spending yet this month.</p>
        ) : (
          <ChartContainer config={config} className="mx-auto aspect-square h-[240px]">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey="name" />} />
              <Pie data={series} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} strokeWidth={2}>
                {series.map((s, i) => <Cell key={i} fill={s.fill} />)}
                <Label
                  content={({ viewBox }) => {
                    if (!viewBox || !('cx' in viewBox)) return null;
                    return (
                      <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                        <tspan x={viewBox.cx} className="fill-foreground text-xl font-semibold">{formatCentsCompact(total)}</tspan>
                        <tspan x={viewBox.cx} dy="18" className="fill-muted-foreground text-xs">spent</tspan>
                      </text>
                    );
                  }}
                />
              </Pie>
            </PieChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
