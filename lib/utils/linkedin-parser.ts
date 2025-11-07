import Papa from 'papaparse';
import { format, parse } from 'date-fns';
import type { LinkedInDailyData, LinkedInWeeklyReportSummary } from '@/lib/types/firestore';

// Parse CSV file for LinkedIn
export async function parseLinkedInCSV<T>(file: File): Promise<T[]> {
  try {
    const text = await file.text();

    return new Promise((resolve, reject) => {
      Papa.parse(text, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          resolve(results.data as T[]);
        },
        error: (error: Error) => {
          console.error(`Error parsing ${file.name}:`, error);
          reject(error);
        },
      });
    });
  } catch (error) {
    throw new Error(`Failed to parse LinkedIn CSV file ${file.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Extract date range from LinkedIn data (they don't encode it in filename)
export function extractDateRangeFromLinkedInData(
  data: Record<string, any>[]
): {
  startDate: string;
  endDate: string;
} | null {
  if (data.length === 0) return null;

  try {
    const dates = data
      .map((row) => row.Date)
      .filter((date) => date)
      .map((date) => {
        // LinkedIn format: MM/DD/YYYY (e.g., "10/20/2025")
        const parsed = parse(date, 'MM/dd/yyyy', new Date());
        return parsed;
      })
      .sort((a, b) => a.getTime() - b.getTime());

    if (dates.length === 0) return null;

    const startDate = format(dates[0], 'yyyy-MM-dd');
    const endDate = format(dates[dates.length - 1], 'yyyy-MM-dd');

    return { startDate, endDate };
  } catch (error) {
    console.error('Error extracting date range from LinkedIn data:', error);
    return null;
  }
}

// Process and combine all LinkedIn CSV data
export function processLinkedInData(
  contentData: Record<string, any>[],
  followersData: Record<string, any>[],
  visitorsData: Record<string, any>[]
): { dailyData: LinkedInDailyData[]; summary: LinkedInWeeklyReportSummary } {
  const dateMap = new Map<string, Partial<LinkedInDailyData> & { date: string }>();

  // Process content data (impressions, clicks, engagement)
  contentData.forEach((row) => {
    const dateStr = row.Date;
    if (!dateStr) return;

    const date = format(parse(dateStr, 'MM/dd/yyyy', new Date()), 'yyyy-MM-dd');

    if (!dateMap.has(date)) {
      dateMap.set(date, { date });
    }
    const dayData = dateMap.get(date)!;

    dayData.impressionsOrganic = parseInt(row['Impressions (organic)'] || '0', 10);
    dayData.impressionsSponsored = parseInt(row['Impressions (sponsored)'] || '0', 10);
    dayData.impressionsTotal = parseInt(row['Impressions (total)'] || '0', 10);
    dayData.uniqueImpressionsOrganic = parseInt(row['Unique impressions (organic)'] || '0', 10);
    dayData.clicksOrganic = parseInt(row['Clicks (organic)'] || '0', 10);
    dayData.clicksSponsored = parseInt(row['Clicks (sponsored)'] || '0', 10);
    dayData.clicksTotal = parseInt(row['Clicks (total)'] || '0', 10);
    dayData.reactionsOrganic = parseInt(row['Reactions (organic)'] || '0', 10);
    dayData.reactionsSponsored = parseInt(row['Reactions (sponsored)'] || '0', 10);
    dayData.reactionsTotal = parseInt(row['Reactions (total)'] || '0', 10);
    dayData.commentsOrganic = parseInt(row['Comments (organic)'] || '0', 10);
    dayData.commentsSponsored = parseInt(row['Comments (sponsored)'] || '0', 10);
    dayData.commentsTotal = parseInt(row['Comments (total)'] || '0', 10);
    dayData.repostsOrganic = parseInt(row['Reposts (organic)'] || '0', 10);
    dayData.repostsSponsored = parseInt(row['Reposts (sponsored)'] || '0', 10);
    dayData.repostsTotal = parseInt(row['Reposts (total)'] || '0', 10);
    dayData.engagementRateOrganic = parseFloat(row['Engagement rate (organic)'] || '0');
    dayData.engagementRateSponsored = parseFloat(row['Engagement rate (sponsored)'] || '0');
    dayData.engagementRateTotal = parseFloat(row['Engagement rate (total)'] || '0');
  });

  // Process followers data
  followersData.forEach((row) => {
    const dateStr = row.Date;
    if (!dateStr) return;

    const date = format(parse(dateStr, 'MM/dd/yyyy', new Date()), 'yyyy-MM-dd');

    if (!dateMap.has(date)) {
      dateMap.set(date, { date });
    }
    const dayData = dateMap.get(date)!;

    dayData.sponsoredFollowers = parseInt(row['Sponsored followers'] || '0', 10);
    dayData.organicFollowers = parseInt(row['Organic followers'] || '0', 10);
    dayData.autoInvitedFollowers = parseInt(row['Auto-invited followers'] || '0', 10);
    dayData.totalFollowers = parseInt(row['Total followers'] || '0', 10);
  });

  // Process visitors data
  visitorsData.forEach((row) => {
    const dateStr = row.Date;
    if (!dateStr) return;

    const date = format(parse(dateStr, 'MM/dd/yyyy', new Date()), 'yyyy-MM-dd');

    if (!dateMap.has(date)) {
      dateMap.set(date, { date });
    }
    const dayData = dateMap.get(date)!;

    dayData.pageViewsDesktop = parseInt(row['Total page views (desktop)'] || '0', 10);
    dayData.pageViewsMobile = parseInt(row['Total page views (mobile)'] || '0', 10);
    dayData.pageViewsTotal = parseInt(row['Total page views (total)'] || '0', 10);
    dayData.uniqueVisitorsDesktop = parseInt(row['Total unique visitors (desktop)'] || '0', 10);
    dayData.uniqueVisitorsMobile = parseInt(row['Total unique visitors (mobile)'] || '0', 10);
    dayData.uniqueVisitorsTotal = parseInt(row['Total unique visitors (total)'] || '0', 10);
  });

  // Convert to array and fill in defaults
  const dailyData = Array.from(dateMap.values()).map((day): LinkedInDailyData => ({
    date: day.date,
    impressionsOrganic: day.impressionsOrganic ?? 0,
    impressionsSponsored: day.impressionsSponsored ?? 0,
    impressionsTotal: day.impressionsTotal ?? 0,
    uniqueImpressionsOrganic: day.uniqueImpressionsOrganic ?? 0,
    clicksOrganic: day.clicksOrganic ?? 0,
    clicksSponsored: day.clicksSponsored ?? 0,
    clicksTotal: day.clicksTotal ?? 0,
    reactionsOrganic: day.reactionsOrganic ?? 0,
    reactionsSponsored: day.reactionsSponsored ?? 0,
    reactionsTotal: day.reactionsTotal ?? 0,
    commentsOrganic: day.commentsOrganic ?? 0,
    commentsSponsored: day.commentsSponsored ?? 0,
    commentsTotal: day.commentsTotal ?? 0,
    repostsOrganic: day.repostsOrganic ?? 0,
    repostsSponsored: day.repostsSponsored ?? 0,
    repostsTotal: day.repostsTotal ?? 0,
    engagementRateOrganic: day.engagementRateOrganic ?? 0,
    engagementRateSponsored: day.engagementRateSponsored ?? 0,
    engagementRateTotal: day.engagementRateTotal ?? 0,
    sponsoredFollowers: day.sponsoredFollowers ?? 0,
    organicFollowers: day.organicFollowers ?? 0,
    autoInvitedFollowers: day.autoInvitedFollowers ?? 0,
    totalFollowers: day.totalFollowers ?? 0,
    pageViewsDesktop: day.pageViewsDesktop ?? 0,
    pageViewsMobile: day.pageViewsMobile ?? 0,
    pageViewsTotal: day.pageViewsTotal ?? 0,
    uniqueVisitorsDesktop: day.uniqueVisitorsDesktop ?? 0,
    uniqueVisitorsMobile: day.uniqueVisitorsMobile ?? 0,
    uniqueVisitorsTotal: day.uniqueVisitorsTotal ?? 0,
  }));

  // Sort by date
  dailyData.sort((a, b) => a.date.localeCompare(b.date));

  // Calculate summary
  const summary = dailyData.reduce(
    (acc, day) => ({
      totalImpressions: acc.totalImpressions + day.impressionsTotal,
      totalOrganicImpressions: acc.totalOrganicImpressions + day.impressionsOrganic,
      totalSponsoredImpressions: acc.totalSponsoredImpressions + day.impressionsSponsored,
      totalClicks: acc.totalClicks + day.clicksTotal,
      totalReactions: acc.totalReactions + day.reactionsTotal,
      totalComments: acc.totalComments + day.commentsTotal,
      totalReposts: acc.totalReposts + day.repostsTotal,
      totalEngagements:
        acc.totalEngagements + day.reactionsTotal + day.commentsTotal + day.repostsTotal,
      averageEngagementRate: acc.averageEngagementRate + day.engagementRateTotal,
      totalFollowers: acc.totalFollowers + day.totalFollowers,
      totalOrganicFollowers: acc.totalOrganicFollowers + day.organicFollowers,
      totalPageViews: acc.totalPageViews + day.pageViewsTotal,
      totalUniqueVisitors: acc.totalUniqueVisitors + day.uniqueVisitorsTotal,
    }),
    {
      totalImpressions: 0,
      totalOrganicImpressions: 0,
      totalSponsoredImpressions: 0,
      totalClicks: 0,
      totalReactions: 0,
      totalComments: 0,
      totalReposts: 0,
      totalEngagements: 0,
      averageEngagementRate: 0,
      totalFollowers: 0,
      totalOrganicFollowers: 0,
      totalPageViews: 0,
      totalUniqueVisitors: 0,
    }
  );

  // Calculate average engagement rate
  if (dailyData.length > 0) {
    summary.averageEngagementRate = summary.averageEngagementRate / dailyData.length;
  }

  return { dailyData, summary };
}

// Generate report name from dates
export function generateLinkedInReportName(startDate: string, endDate: string): string {
  try {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const startFormatted = format(start, 'MMM d');
    const endFormatted = format(end, 'MMM d, yyyy');
    return `Week of ${startFormatted} - ${endFormatted}`;
  } catch (error) {
    return `LinkedIn Report ${startDate} - ${endDate}`;
  }
}
