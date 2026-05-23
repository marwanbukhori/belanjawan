'use client';

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from '@/components/ui/chart';
import type { CashflowPoint } from '@/lib/dashboard/queries';

const config = {
  income:  { label: 'Income',  color: 'var(--chart-2)' },
  expense: { label: 'Expense', color: 'var(--chart-1)' },
} satisfies ChartConfig;

export function CashflowChart({ data }: { data: CashflowPoint[] }) {
  // Convert cents to MYR for axis readability
  const series = data.map((p) => ({
    ...p,
    income:  p.income  / 100,
    expense: p.expense / 100,
  }));

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Cashflow</CardTitle>
        <CardDescription>Last 6 months</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="h-[260px] w-full">
          <AreaChart data={series} margin={{ left: 8, right: 12, top: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="g-income" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-income)" stopOpacity={0.4} />
                <stop offset="100%" stopColor="var(--color-income)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="g-expense" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-expense)" stopOpacity={0.4} />
                <stop offset="100%" stopColor="var(--color-expense)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeOpacity={0.15} />
            <XAxis dataKey="month_label" tickLine={false} axisLine={false} fontSize={12} />
            <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => `RM ${v}`} width={60} />
            <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
            <Area type="monotone" dataKey="income"  stroke="var(--color-income)"  fill="url(#g-income)"  strokeWidth={2} />
            <Area type="monotone" dataKey="expense" stroke="var(--color-expense)" fill="url(#g-expense)" strokeWidth={2} />
            <ChartLegend content={<ChartLegendContent />} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
