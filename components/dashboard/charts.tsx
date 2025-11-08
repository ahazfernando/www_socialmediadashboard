'use client';

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useState } from 'react';
import { format } from 'date-fns';
import type { WeeklyReport, DailyData } from '@/lib/types/firestore';

// --- IMPORTS ---
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
// -------------------------

interface WeeklyOverviewChartProps {
  reports: WeeklyReport[];
}


const weeklyChartConfig = {
  views: {
    label: 'Total Views',
    color: 'var(--chart-1)', // Now #655D8A
  },
  visits: {
    label: 'Page Visits',
    color: 'var(--chart-2)', // Now #7897AB
  },
  interactions: {
    label: 'Interactions',
    color: 'var(--chart-3)', // Now #D885A3
  },
  videoViews: {
    label: 'Video Views',
    color: 'var(--chart-4)', // Now #FDCEB9
  },
} satisfies ChartConfig;

export function WeeklyOverviewChart({ reports }: WeeklyOverviewChartProps) {
  // Reverse reports to show chronological order (oldest → newest)
  const data = [...reports].reverse().map((report) => ({
    name: report.reportName,
    views: report.summary.totalViews,
    visits: report.summary.totalVisits,
    interactions: report.summary.totalInteractions,
    videoViews: report.summary.totalVideoViews,
  }));

  return (
    <Card className='px-2 sm:px-0'>
      <CardHeader>
        <CardTitle>Page Performance Over Time</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={weeklyChartConfig}
          className="aspect-auto h-[300px] w-full"
        >
          <AreaChart
            data={data}
            margin={{
              top: 10,
              right: 30,
              left: 0,
              bottom: 0,
            }}
          >
            <defs>
              <linearGradient id="fillViews" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-views)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-views)"
                  stopOpacity={0.1}
                />
              </linearGradient>
              <linearGradient id="fillVisits" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-visits)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-visits)"
                  stopOpacity={0.1}
                />
              </linearGradient>
              <linearGradient id="fillInteractions" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-interactions)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-interactions)"
                  stopOpacity={0.1}
                />
              </linearGradient>
              <linearGradient id="fillVideoViews" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-videoViews)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-videoViews)"
                  stopOpacity={0.1}
                />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />

            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />

            <Area
              type="monotone"
              dataKey="views"
              stroke="var(--color-views)"
              fillOpacity={1}
              fill="url(#fillViews)"
              name="Total Views"
              stackId="1"
            />
            <Area
              type="monotone"
              dataKey="visits"
              stroke="var(--color-visits)"
              fillOpacity={1}
              fill="url(#fillVisits)"
              name="Page Visits"
              stackId="1"
            />
            <Area
              type="monotone"
              dataKey="interactions"
              stroke="var(--color-interactions)"
              fillOpacity={1}
              fill="url(#fillInteractions)"
              name="Interactions"
              stackId="1"
            />
            <Area
              type="monotone"
              dataKey="videoViews"
              stroke="var(--color-videoViews)"
              fillOpacity={1}
              fill="url(#fillVideoViews)"
              name="Video Views"
              stackId="1"
            />

            <ChartLegend content={<ChartLegendContent />} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

const dailyChartConfig = {
  views: {
    label: 'Views',
    color: 'var(--chart-1)',
  },
  interactions: {
    label: 'Interactions',
    color: 'var(--chart-2)',
  },
  visits: {
    label: 'Visits',
    color: 'var(--chart-3)',
  },
  videoViews: {
    label: 'Video Views',
    color: 'var(--chart-4)',
  },
} satisfies ChartConfig;

interface DailyPerformanceChartProps {
  dailyData: DailyData[];
}

export function DailyPerformanceChart({ dailyData }: DailyPerformanceChartProps) {
  const [metric, setMetric] = useState<
    'views' | 'interactions' | 'visits' | 'videoViews'
  >('views');

  const data = dailyData.map((day) => ({
    date: format(new Date(day.date), 'EEE'), // Short day name (e.g., "Mon")
    fullDate: day.date,
    views: day.views,
    interactions: day.interactions,
    visits: day.visits,
    videoViews: day.videoViews,
  }));

  // Use the chart config to build the dropdown options
  const metricOptions = Object.entries(dailyChartConfig).map(
    ([key, config]) => ({
      value: key,
      label: config.label,
    })
  );

  return (
    <Card className='mx-2'>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Daily Activity In The Past Week</CardTitle>
          <Select
            value={metric}
            onValueChange={(value) => setMetric(value as typeof metric)}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Select metric" />
            </SelectTrigger>
            <SelectContent>
              {metricOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={dailyChartConfig}
          className="aspect-auto h-[300px] w-full"
        >
          <BarChart accessibilityLayer data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
            />
            <YAxis />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <Bar
              dataKey={metric}
              radius={5}
              fill={`var(--color-${metric})`}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

const followerChartConfig = {
  follows: {
    label: 'New Followers',
    color: 'var(--chart-1)', // Using chart-1, but you can change it
  },
} satisfies ChartConfig;

interface FollowerGrowthChartProps {
  reports: WeeklyReport[];
}

export function FollowerGrowthChart({ reports }: FollowerGrowthChartProps) {
  // Reverse reports to show chronological order (oldest → newest)
  const data = [...reports].reverse().map((report) => ({
    name: report.reportName,
    follows: report.summary.totalFollows,
  }));

  return (
    <Card className='mx-2'>
      <CardHeader>
        <CardTitle>New Followers Per Week</CardTitle>
      </CardHeader>
      <CardContent>
        {/* 1. Wrap in ChartContainer */}
        <ChartContainer
          config={followerChartConfig}
          className="aspect-auto h-[300px] w-full"
        >
          <AreaChart data={data}>
            {/* 2. Add gradient defs */}
            <defs>
              <linearGradient id="fillFollows" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-follows)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-follows)"
                  stopOpacity={0.1}
                />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />

            {/* 3. Add shadcn ChartTooltip */}
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            
            {/* 4. Update Area component */}
            <Area
              type="monotone"
              dataKey="follows"
              stroke="var(--color-follows)"
              fill="url(#fillFollows)"
              fillOpacity={1}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}