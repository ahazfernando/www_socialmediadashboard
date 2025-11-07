import Papa from 'papaparse';
import { format, parse } from 'date-fns';
import type { DailyData, Post, WeeklyReportSummary } from '@/lib/types/firestore';

// Parse date from filename like "Oct-27-2025_Nov-01-2025_Posts.csv"
export function parseDateRangeFromFilename(filename: string): {
  startDate: string;
  endDate: string;
} | null {
  // Match pattern like "Oct-27-2025_Nov-01-2025"
  const match = filename.match(/^([A-Za-z]{3}-\d{2}-\d{4})_([A-Za-z]{3}-\d{2}-\d{4})/);
  if (!match) return null;

  try {
    const startDateStr = match[1]; // "Oct-27-2025"
    const endDateStr = match[2]; // "Nov-01-2025"

    const startDate = parse(startDateStr, 'MMM-dd-yyyy', new Date());
    const endDate = parse(endDateStr, 'MMM-dd-yyyy', new Date());

    return {
      startDate: format(startDate, 'yyyy-MM-dd'),
      endDate: format(endDate, 'yyyy-MM-dd'),
    };
  } catch (error) {
    console.error('Error parsing date range:', error);
    return null;
  }
}

// Parse CSV file
export async function parseCSV<T>(file: File): Promise<T[]> {
  try {
    const buffer = await file.arrayBuffer();
    const uint8 = new Uint8Array(buffer);
    let text;

    // Detect encoding based on BOM (Byte Order Mark)
    if (uint8[0] === 0xFF && uint8[1] === 0xFE) {
      // This is a hack to remove the BOM before decoding
      const decoder = new TextDecoder('utf-16le');
      text = decoder.decode(buffer.slice(2));
    } else {
      const decoder = new TextDecoder('utf-8');
      text = decoder.decode(buffer);
    }

    // Aggressively find the start of the real CSV data by looking for the header
    const headerIndex = text.indexOf('"Date","Primary"');
    if (headerIndex > -1) {
      text = text.substring(headerIndex);
    }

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
    throw new Error(`Failed to parse CSV file ${file.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export function processAndSummarizeDailyData(dailyCSVs: {
  views?: Record<string, string | number | null>[];
  viewers?: Record<string, string | number | null>[];
  reach?: Record<string, string | number | null>[];
  interactions?: Record<string, string | number | null>[];
  follows?: Record<string, string | number | null>[];
  linkClicks?: Record<string, string | number | null>[];
  visits?: Record<string, string | number | null>[];
  videoViews?: Record<string, string | number | null>[];
}): { dailyData: DailyData[]; summary: WeeklyReportSummary } {
  const dateMap = new Map<string, Partial<DailyData> & { date: string }>();

  const processMetric = (data: Record<string, string | number | null>[] | undefined, metric: keyof DailyData) => {
    if (!data) return;
    data.forEach((row) => {
      const date = row.Date as string || row.date as string;
      if (!date) return;

      if (!dateMap.has(date)) {
        dateMap.set(date, { date });
      }
      const dayData = dateMap.get(date)!;
      
      const value = parseInt(row.Primary as string || row.primary as string || '0', 10);
      if (!isNaN(value)) {
        (dayData as any)[metric] = value;
      }
    });
  };

  processMetric(dailyCSVs.views, 'views');
  processMetric(dailyCSVs.viewers, 'viewers');
  processMetric(dailyCSVs.reach, 'reach');
  processMetric(dailyCSVs.interactions, 'interactions');
  processMetric(dailyCSVs.follows, 'follows');
  processMetric(dailyCSVs.linkClicks, 'linkClicks');
  processMetric(dailyCSVs.visits, 'visits');
  processMetric(dailyCSVs.videoViews, 'videoViews');

  const dailyData = Array.from(dateMap.values()).map((day): DailyData => ({
    date: day.date,
    views: day.views ?? 0,
    viewers: day.viewers !== undefined ? day.viewers : null,
    reach: day.reach !== undefined ? day.reach : null,
    interactions: day.interactions ?? 0,
    follows: day.follows ?? 0,
    linkClicks: day.linkClicks ?? 0,
    visits: day.visits ?? 0,
    videoViews: day.videoViews !== undefined ? day.videoViews : null,
  }));

  const summary = dailyData.reduce(
    (acc, day) => ({
      totalViews: acc.totalViews + (day.views ?? 0),
      totalViewers: acc.totalViewers + (day.viewers ?? 0),
      totalReach: acc.totalReach + (day.reach ?? 0),
      totalInteractions: acc.totalInteractions + (day.interactions ?? 0),
      totalFollows: acc.totalFollows + (day.follows ?? 0),
      totalLinkClicks: acc.totalLinkClicks + (day.linkClicks ?? 0),
      totalVisits: acc.totalVisits + (day.visits ?? 0),
      totalVideoViews: acc.totalVideoViews + (day.videoViews ?? 0),
    }),
    {
      totalViews: 0,
      totalViewers: 0,
      totalReach: 0,
      totalInteractions: 0,
      totalFollows: 0,
      totalLinkClicks: 0,
      totalVisits: 0,
      totalVideoViews: 0,
    }
  );

  return { dailyData, summary };
}

// Process posts CSV
export function processPostsCSV(postsData: Record<string, string | number | null>[]): Post[] {
  return postsData.map((row) => {
    // Parse publish time
    let publishTime = '';
    try {
      if (row['Publish time'] || row['Publish Time']) {
        const timeStr = row['Publish time'] as string || row['Publish Time'] as string;
        publishTime = new Date(timeStr).toISOString();
      }
    } catch (error) {
      console.error('Error parsing publish time:', error);
    }

    // Calculate engagements (Reactions + Comments + Shares)
    const reactions = parseInt(row.Reactions as string || '0', 10) || 0;
    const comments = parseInt(row.Comments as string || '0', 10) || 0;
    const shares = parseInt(row.Shares as string || '0', 10) || 0;
    const engagements = reactions + comments + shares;

    return {
      postId: row['Post ID'] as string || row['Post Id'] as string || '',
      text: row.Title as string || row['Post Title'] as string || '',
      permalink: row.Permalink as string || row['Post URL'] as string || '',
      publishTime,
      views: parseInt(row.Views as string || '0', 10) || 0,
      videoViews: parseInt(row['Video Views'] as string || '0', 10) || 0,
      reach: parseInt(row.Reach as string || '0', 10) || 0,
      engagements,
      reactions,
      comments,
      shares,
      totalClicks: parseInt(row['Total clicks'] as string || row['Total Clicks'] as string || '0', 10) || 0,
      linkClicks: parseInt(row['Link Clicks'] as string || row['Link clicks'] as string || '0', 10) || 0,
      photoClicks: parseInt(
        row['Matched Audience Targeting Consumption (Photo Click)'] as string ||
          row['Photo Clicks'] as string ||
          '0',
        10
      ) || 0,
      otherClicks: parseInt(row['Other Clicks'] as string || '0', 10) || 0,
      secondsViewed: parseFloat(row['Seconds viewed'] as string || '0') || 0,
      averageSecondsViewed: parseFloat(row['Average Seconds viewed'] as string || '0') || 0,
      estimatedEarnings: parseFloat(row['Estimated earnings (USD)'] as string || '0') || 0,
      adCPM: parseFloat(row['Ad CPM (USD)'] as string || '0') || 0,
      adImpressions: parseInt(row['Ad impressions'] as string || '0', 10) || 0,
    };
  });
}

// Generate report name from dates
export function generateReportName(startDate: string, endDate: string): string {
  try {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const startFormatted = format(start, 'MMM d');
    const endFormatted = format(end, 'MMM d, yyyy');
    return `Week of ${startFormatted} - ${endFormatted}`;
  } catch (error) {
    return `Report ${startDate} - ${endDate}`;
  }
}

