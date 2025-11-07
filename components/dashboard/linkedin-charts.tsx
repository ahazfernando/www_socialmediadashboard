'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';
import type { LinkedInWeeklyReport } from '@/lib/types/firestore';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';

const weeklyOverviewChartConfig = {
  impressions: {
    label: 'Impressions',
    color: 'var(--chart-1)',
  },
  engagements: {
    label: 'Engagements',
    color: 'var(--chart-2)',
  },
  pageViews: {
    label: 'Page Views',
    color: 'var(--chart-3)',
  },
} satisfies ChartConfig;

interface LinkedInWeeklyOverviewChartProps {
  reports: (LinkedInWeeklyReport & { id: string })[];
}

export function LinkedInWeeklyOverviewChart({ reports }: LinkedInWeeklyOverviewChartProps) {
  // Reverse reports to show chronological order (oldest → newest)
  const data = [...reports].reverse().map((report) => ({
    name: report.reportName,
    impressions: report.summary.totalImpressions,
    engagements: report.summary.totalEngagements,
    pageViews: report.summary.totalPageViews,
    followers: report.summary.totalFollowers,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Weekly Performance Overview</CardTitle>
        <CardDescription>Tracking key LinkedIn metrics over time</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={weeklyOverviewChartConfig}
          className="aspect-auto h-[300px] w-full"
        >
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Area type="monotone" dataKey="impressions" stackId="1" stroke="var(--color-impressions)" fill="var(--color-impressions)" name="Impressions" />
            <Area type="monotone" dataKey="engagements" stackId="1" stroke="var(--color-engagements)" fill="var(--color-engagements)" name="Engagements" />
            <Area type="monotone" dataKey="pageViews" stackId="1" stroke="var(--color-pageViews)" fill="var(--color-pageViews)" name="Page Views" />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

const dailyPerformanceChartConfig = {
  impressions: {
    label: 'Impressions',
    color: 'var(--chart-1)',
  },
  engagements: {
    label: 'Engagements',
    color: 'var(--chart-2)',
  },
  clicks: {
    label: 'Clicks',
    color: 'var(--chart-3)',
  },
} satisfies ChartConfig;

interface LinkedInDailyPerformanceChartProps {
  dailyData: LinkedInWeeklyReport['dailyData'];
}

export function LinkedInDailyPerformanceChart({ dailyData }: LinkedInDailyPerformanceChartProps) {
  const data = dailyData.map((day) => ({
    date: new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    impressions: day.impressionsTotal,
    engagements: day.reactionsTotal + day.commentsTotal + day.repostsTotal,
    clicks: day.clicksTotal,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daily Performance</CardTitle>
        <CardDescription>Daily breakdown for the latest week</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={dailyPerformanceChartConfig}
          className="aspect-auto h-[300px] w-full"
        >
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar dataKey="impressions" fill="var(--color-impressions)" name="Impressions" />
            <Bar dataKey="engagements" fill="var(--color-engagements)" name="Engagements" />
            <Bar dataKey="clicks" fill="var(--color-clicks)" name="Clicks" />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

const followerGrowthChartConfig = {
  totalFollowers: {
    label: 'Total Followers',
    color: 'var(--chart-1)',
  },
  organicFollowers: {
    label: 'Organic Followers',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

interface LinkedInFollowerGrowthChartProps {
  reports: (LinkedInWeeklyReport & { id: string })[];
}

export function LinkedInFollowerGrowthChart({ reports }: LinkedInFollowerGrowthChartProps) {
  // Reverse reports to show chronological order (oldest → newest)
  const data = [...reports].reverse().map((report) => ({
    name: report.reportName,
    organicFollowers: report.summary.totalOrganicFollowers,
    totalFollowers: report.summary.totalFollowers,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Follower Growth Over Time</CardTitle>
        <CardDescription>Weekly follower acquisition trends</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={followerGrowthChartConfig}
          className="aspect-auto h-[300px] w-full"
        >
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Area
              type="monotone"
              dataKey="totalFollowers"
              stackId="1"
              stroke="var(--color-totalFollowers)"
              fill="var(--color-totalFollowers)"
              name="Total Followers"
            />
            <Area
              type="monotone"
              dataKey="organicFollowers"
              stackId="2"
              stroke="var(--color-organicFollowers)"
              fill="var(--color-organicFollowers)"
              name="Organic Followers"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

const engagementBreakdownChartConfig = {
  reactions: {
    label: 'Reactions',
    color: 'var(--chart-1)',
  },
  comments: {
    label: 'Comments',
    color: 'var(--chart-2)',
  },
  reposts: {
    label: 'Reposts',
    color: 'var(--chart-3)',
  },
} satisfies ChartConfig;

interface LinkedInEngagementBreakdownChartProps {
  dailyData: LinkedInWeeklyReport['dailyData'];
}

export function LinkedInEngagementBreakdownChart({ dailyData }: LinkedInEngagementBreakdownChartProps) {
  const data = dailyData.map((day) => ({
    date: new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    reactions: day.reactionsTotal,
    comments: day.commentsTotal,
    reposts: day.repostsTotal,
    engagementRate: (day.engagementRateTotal * 100).toFixed(2),
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Engagement Breakdown</CardTitle>
        <CardDescription>Daily engagement types and rate</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={engagementBreakdownChartConfig}
          className="aspect-auto h-[300px] w-full"
        >
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar dataKey="reactions" fill="var(--color-reactions)" name="Reactions" stackId="a" />
            <Bar dataKey="comments" fill="var(--color-comments)" name="Comments" stackId="a" />
            <Bar dataKey="reposts" fill="var(--color-reposts)" name="Reposts" stackId="a" />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

const pageVisitorsChartConfig = {
  pageViews: {
    label: 'Page Views',
    color: 'var(--chart-1)',
  },
  uniqueVisitors: {
    label: 'Unique Visitors',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

interface LinkedInPageVisitorsChartProps {
  dailyData: LinkedInWeeklyReport['dailyData'];
}

export function LinkedInPageVisitorsChart({ dailyData }: LinkedInPageVisitorsChartProps) {
  const data = dailyData.map((day) => ({
    date: new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    pageViews: day.pageViewsTotal,
    uniqueVisitors: day.uniqueVisitorsTotal,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Page Visitors</CardTitle>
        <CardDescription>Daily page views and unique visitors</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={pageVisitorsChartConfig}
          className="aspect-auto h-[300px] w-full"
        >
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Area type="monotone" dataKey="pageViews" stackId="1" stroke="var(--color-pageViews)" fill="var(--color-pageViews)" name="Page Views" />
            <Area type="monotone" dataKey="uniqueVisitors" stackId="1" stroke="var(--color-uniqueVisitors)" fill="var(--color-uniqueVisitors)" name="Unique Visitors" />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
