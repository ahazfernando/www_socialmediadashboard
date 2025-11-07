import { NextRequest, NextResponse } from 'next/server';
import {
  parseLinkedInCSV,
  processLinkedInData,
  extractDateRangeFromLinkedInData,
  generateLinkedInReportName,
} from '@/lib/utils/linkedin-parser';
import { verifyIdToken, getUserDataWithAdmin } from '@/lib/firebase/admin-auth';
import { saveWeeklyReportWithAdmin } from '@/lib/firebase/firestore-admin';
import type { LinkedInWeeklyReport } from '@/lib/types/firestore';
import { COLLECTIONS } from '@/lib/types/firestore';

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

    // Verify user is admin
    let userData = await getUserDataWithAdmin(decodedToken.uid);

    if (!userData && decodedToken.email) {
      console.warn('⚠️ Could not fetch user data with Admin SDK, using token email as fallback');
      userData = {
        email: decodedToken.email || '',
        displayName: decodedToken.email?.split('@')[0] || 'User',
        role: 'admin',
      };
      console.log('⚠️ Using fallback: assuming admin role from valid token');
    }

    if (!userData || userData.role !== 'admin') {
      return NextResponse.json(
        {
          error: 'Unauthorized: Admin access required',
          hint: 'Make sure your user document in Firestore has role: "admin"',
        },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const clientId = formData.get('clientId') as string;
    const dashboardId = formData.get('dashboardId') as string;
    const startDate = formData.get('startDate') as string;
    const endDate = formData.get('endDate') as string;
    const userId = decodedToken.uid;

    if (!clientId || !dashboardId) {
      return NextResponse.json(
        { error: 'Missing clientId or dashboardId' },
        { status: 400 }
      );
    }

    // Validate date range
    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: 'Missing startDate or endDate. LinkedIn uploads require date range.' },
        { status: 400 }
      );
    }

    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
      return NextResponse.json(
        { error: 'Invalid date format. Use YYYY-MM-DD format.' },
        { status: 400 }
      );
    }

    // Validate date order
    if (new Date(startDate) > new Date(endDate)) {
      return NextResponse.json(
        { error: 'Start date must be before or equal to end date' },
        { status: 400 }
      );
    }

    // Get LinkedIn CSV files (only 3 files)
    const contentFile = formData.get('contentFile') as File;
    const followersFile = formData.get('followersFile') as File;
    const visitorsFile = formData.get('visitorsFile') as File;

    // Validate files
    const missingFiles = [];
    if (!contentFile || !(contentFile instanceof File)) missingFiles.push('contentFile');
    if (!followersFile || !(followersFile instanceof File)) missingFiles.push('followersFile');
    if (!visitorsFile || !(visitorsFile instanceof File)) missingFiles.push('visitorsFile');

    if (missingFiles.length > 0) {
      return NextResponse.json(
        { error: `Missing required files: ${missingFiles.join(', ')}` },
        { status: 400 }
      );
    }

    console.log('📤 Parsing LinkedIn CSV files...');

    // Parse all CSV files
    const [contentData, followersData, visitorsData] = await Promise.all([
      parseLinkedInCSV<Record<string, any>>(contentFile),
      parseLinkedInCSV<Record<string, any>>(followersFile),
      parseLinkedInCSV<Record<string, any>>(visitorsFile),
    ]);

    // Use provided date range (from form input)
    const dateRange = { startDate, endDate };

    // Optionally validate that CSV data matches provided date range
    const csvDateRange = extractDateRangeFromLinkedInData(contentData);
    if (csvDateRange) {
      console.log(`📊 CSV date range: ${csvDateRange.startDate} to ${csvDateRange.endDate}`);
      console.log(`📅 Provided date range: ${startDate} to ${endDate}`);

      // Warn if dates don't match (but don't fail)
      if (csvDateRange.startDate !== startDate || csvDateRange.endDate !== endDate) {
        console.warn('⚠️ WARNING: Provided dates do not match CSV data dates');
        console.warn(`   CSV has: ${csvDateRange.startDate} to ${csvDateRange.endDate}`);
        console.warn(`   You provided: ${startDate} to ${endDate}`);
      }
    }

    console.log(`📅 Using date range: ${dateRange.startDate} to ${dateRange.endDate}`);

    // Process and combine all data
    const { dailyData, summary } = processLinkedInData(
      contentData,
      followersData,
      visitorsData
    );

    // Validate daily data
    if (dailyData.length === 0) {
      return NextResponse.json(
        { error: 'No daily data found in CSV files. Please check the CSV format.' },
        { status: 400 }
      );
    }

    // Create weekly report
    const report: LinkedInWeeklyReport = {
      reportName: generateLinkedInReportName(dateRange.startDate, dateRange.endDate),
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      summary,
      dailyData,
      uploadedBy: userId,
    };

    console.log(`✅ Processing LinkedIn report: ${report.reportName}`);
    console.log(`📊 Platform: LinkedIn`);
    console.log(`📈 Daily data points: ${dailyData.length}`);
    console.log(`📊 Total impressions: ${summary.totalImpressions}`);
    console.log(`👥 Total followers gained: ${summary.totalFollowers}`);

    // Save to Firestore using Admin SDK
    // Use separate collection for LinkedIn reports
    const reportId = dateRange.startDate;
    const db = await import('@/lib/firebase/admin-auth').then((m) => m.getAdminDb());

    if (db) {
      const reportRef = db
        .collection(COLLECTIONS.CLIENTS)
        .doc(clientId)
        .collection(COLLECTIONS.DASHBOARDS)
        .doc(dashboardId)
        .collection(COLLECTIONS.LINKEDIN_WEEKLY_REPORTS)
        .doc(reportId);

      await reportRef.set({
        ...report,
        createdAt: new Date(),
      });
      console.log(`✅ Successfully saved LinkedIn report with ID: ${reportId}`);
    } else {
      throw new Error('Admin SDK not available. Please configure Firebase Admin SDK.');
    }

    return NextResponse.json({
      success: true,
      reportId,
      reportName: report.reportName,
      message: 'LinkedIn weekly report uploaded successfully',
      stats: {
        days: dailyData.length,
        totalImpressions: summary.totalImpressions,
        totalEngagements: summary.totalEngagements,
        totalFollowers: summary.totalFollowers,
      },
    });
  } catch (error) {
    console.error('❌ Error processing LinkedIn upload:', error);

    let errorMessage = 'Unknown error occurred during upload';
    let errorDetails = '';

    if (error instanceof Error) {
      errorMessage = error.message;
      errorDetails = error.stack || '';

      if (errorMessage.includes('parse') || errorMessage.includes('CSV')) {
        errorMessage = `CSV parsing error: ${errorMessage}. Please check your LinkedIn CSV file format.`;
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
