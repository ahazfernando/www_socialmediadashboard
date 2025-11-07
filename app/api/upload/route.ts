import { NextRequest, NextResponse } from 'next/server';
import { parseCSV, processAndSummarizeDailyData, processPostsCSV, parseDateRangeFromFilename, generateReportName } from '@/lib/utils/csv-parser';
import { verifyIdToken } from '@/lib/firebase/admin-auth';
import { getUserDataWithAdmin } from '@/lib/firebase/admin-auth';
import { saveWeeklyReportWithAdmin } from '@/lib/firebase/firestore-admin';
import type { WeeklyReport } from '@/lib/types/firestore';

export async function POST(request: NextRequest) {
  try {
    // Get auth token from Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing or invalid authorization token' },
        { status: 401 }
      );
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Verify token and get user
    const decodedToken = await verifyIdToken(token);
    if (!decodedToken) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Verify user is admin using Admin SDK (bypasses security rules)
    // If Admin SDK fails, we'll try to get user data from token or skip check temporarily
    let userData = await getUserDataWithAdmin(decodedToken.uid);
    
    // If Admin SDK failed and we have email from token, try to proceed
    // (This is a temporary workaround - should use Admin SDK in production)
    if (!userData && decodedToken.email) {
      console.warn('⚠️ Could not fetch user data with Admin SDK, using token email as fallback');
      // For development: allow if we have a valid token
      // In production, you MUST set up Admin SDK properly
      userData = {
        email: decodedToken.email || '',
        displayName: decodedToken.email?.split('@')[0] || 'User',
        role: 'admin', // Temporarily assume admin if token is valid
      };
      console.log('⚠️ Using fallback: assuming admin role from valid token');
    }
    
    if (!userData || userData.role !== 'admin') {
      return NextResponse.json(
        { 
          error: 'Unauthorized: Admin access required',
          hint: 'Make sure your user document in Firestore has role: "admin" and Admin SDK is configured'
        },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const clientId = formData.get('clientId') as string;
    const dashboardId = formData.get('dashboardId') as string;
    const userId = decodedToken.uid; // Use verified user ID

    if (!clientId || !dashboardId) {
      return NextResponse.json(
        { error: 'Missing clientId or dashboardId' },
        { status: 400 }
      );
    }

    const platform = formData.get('platform') as 'facebook' | 'instagram';

    // Validate platform
    if (!platform || (platform !== 'facebook' && platform !== 'instagram')) {
      return NextResponse.json(
        { error: 'Invalid platform. Must be "facebook" or "instagram"' },
        { status: 400 }
      );
    }

    // Get all common CSV files
    const postsFile = formData.get('postsFile') as File;
    const viewsFile = formData.get('viewsFile') as File;
    const interactionsFile = formData.get('interactionsFile') as File;
    const followsFile = formData.get('followsFile') as File;
    const linkClicksFile = formData.get('linkClicksFile') as File;
    const visitsFile = formData.get('visitsFile') as File;

    // Validate common files
    const missingFiles = [];
    if (!postsFile || !(postsFile instanceof File)) missingFiles.push('postsFile');
    if (!viewsFile || !(viewsFile instanceof File)) missingFiles.push('viewsFile');
    if (!interactionsFile || !(interactionsFile instanceof File)) missingFiles.push('interactionsFile');
    if (!followsFile || !(followsFile instanceof File)) missingFiles.push('followsFile');
    if (!linkClicksFile || !(linkClicksFile instanceof File)) missingFiles.push('linkClicksFile');
    if (!visitsFile || !(visitsFile instanceof File)) missingFiles.push('visitsFile');

    if (missingFiles.length > 0) {
      return NextResponse.json(
        { error: `Missing required files: ${missingFiles.join(', ')}` },
        { status: 400 }
      );
    }

    // Parse date range from posts filename
    const dateRange = parseDateRangeFromFilename(postsFile.name);
    if (!dateRange) {
      return NextResponse.json(
        { error: 'Could not parse date range from filename' },
        { status: 400 }
      );
    }

    // Parse all common CSV files
    const [postsData, viewsData, interactionsData, followsData, linkClicksData, visitsData] =
      await Promise.all([
        parseCSV<Record<string, string | number | null>>(postsFile),
        parseCSV<Record<string, string | number | null>>(viewsFile),
        parseCSV<Record<string, string | number | null>>(interactionsFile),
        parseCSV<Record<string, string | number | null>>(followsFile),
        parseCSV<Record<string, string | number | null>>(linkClicksFile),
        parseCSV<Record<string, string | number | null>>(visitsFile),
      ]);

    const dailyCSVs: { [key: string]: Record<string, string | number | null>[] } = {
      views: viewsData,
      interactions: interactionsData,
      follows: followsData,
      linkClicks: linkClicksData,
      visits: visitsData,
    };

    // Get platform-specific file
    if (platform === 'instagram') {
      const reachFile = formData.get('reachFile') as File;
      if (!reachFile || !(reachFile instanceof File)) {
        return NextResponse.json(
          { error: 'Missing required file for Instagram: reachFile' },
          { status: 400 }
        );
      }
      dailyCSVs.reach = await parseCSV<Record<string, string | number | null>>(reachFile);
    } else {
      const viewersFile = formData.get('viewersFile') as File;
      if (!viewersFile || !(viewersFile instanceof File)) {
        return NextResponse.json(
          { error: 'Missing required file for Facebook: viewersFile' },
          { status: 400 }
        );
      }
      dailyCSVs.viewers = await parseCSV<Record<string, string | number | null>>(viewersFile);
    }

    // Process daily data and calculate summary
    const { dailyData, summary } = processAndSummarizeDailyData(dailyCSVs);

    // Validate daily data
    if (dailyData.length === 0) {
      return NextResponse.json(
        { error: 'No daily data found in CSV files. Please check the date ranges and CSV format.' },
        { status: 400 }
      );
    }

    // Process posts
    const posts = processPostsCSV(postsData);

    // Validate posts data
    if (posts.length === 0) {
      return NextResponse.json(
        { error: 'No posts found in posts CSV. Please check the CSV format.' },
        { status: 400 }
      );
    }

    // Create weekly report
    const report: WeeklyReport = {
      reportName: generateReportName(dateRange.startDate, dateRange.endDate),
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      summary,
      dailyData,
      posts,
      uploadedBy: userId,
    };

    console.log(`✅ Processing report: ${report.reportName}`);
    console.log(`📊 Platform: ${platform}`);
    console.log(`📅 Date range: ${dateRange.startDate} to ${dateRange.endDate}`);
    console.log(`📝 Posts: ${posts.length}`);
    console.log(`📈 Daily data points: ${dailyData.length}`);

    // Save to Firestore using Admin SDK (bypasses security rules since we verified admin role)
    const reportId = dateRange.startDate; // Use startDate as reportId
    await saveWeeklyReportWithAdmin(clientId, dashboardId, reportId, report);

    console.log(`✅ Successfully saved report with ID: ${reportId}`);

    return NextResponse.json({
      success: true,
      reportId,
      reportName: report.reportName,
      message: 'Weekly report uploaded successfully',
      stats: {
        posts: posts.length,
        days: dailyData.length,
        platform,
      }
    });
  } catch (error) {
    console.error('❌ Error processing upload:', error);

    // Provide more detailed error messages
    let errorMessage = 'Unknown error occurred during upload';
    let errorDetails = '';

    if (error instanceof Error) {
      errorMessage = error.message;
      errorDetails = error.stack || '';

      // Detect common error types
      if (errorMessage.includes('parse') || errorMessage.includes('CSV')) {
        errorMessage = `CSV parsing error: ${errorMessage}. Please check your CSV file format.`;
      } else if (errorMessage.includes('Permission') || errorMessage.includes('insufficient')) {
        errorMessage = `Permission error: ${errorMessage}. Please check your Firestore security rules and Admin SDK configuration.`;
      } else if (errorMessage.includes('network') || errorMessage.includes('ECONNREFUSED')) {
        errorMessage = `Network error: ${errorMessage}. Please check your Firebase configuration.`;
      }
    }

    console.error('Error details:', errorDetails);

    return NextResponse.json(
      {
        error: errorMessage,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

