import { getAdminDb } from './admin-auth';
import { getDb } from './firestore';
import { doc, setDoc } from 'firebase/firestore';
import { COLLECTIONS } from '@/lib/types/firestore';
import type { WeeklyReport } from '@/lib/types/firestore';

// Save weekly report using Admin SDK (bypasses security rules) or fallback to client SDK
export async function saveWeeklyReportWithAdmin(
  clientId: string,
  dashboardId: string,
  reportId: string,
  report: WeeklyReport
): Promise<void> {
  try {
    const adminDb = await getAdminDb();
    
    if (adminDb) {
      // Use Admin SDK (bypasses security rules)
      const reportRef = adminDb
        .collection(COLLECTIONS.CLIENTS)
        .doc(clientId)
        .collection(COLLECTIONS.DASHBOARDS)
        .doc(dashboardId)
        .collection(COLLECTIONS.WEEKLY_REPORTS)
        .doc(reportId);

      await reportRef.set({
        ...report,
        createdAt: new Date(),
      });
    } else {
      // Fallback: Use client SDK (requires proper auth token in context)
      // Note: This will fail if security rules don't allow it
      // For development, you may need to temporarily open the rules
      const db = getDb();
      const reportRef = doc(
        db,
        COLLECTIONS.CLIENTS,
        clientId,
        COLLECTIONS.DASHBOARDS,
        dashboardId,
        COLLECTIONS.WEEKLY_REPORTS,
        reportId
      );
      
      await setDoc(reportRef, {
        ...report,
        createdAt: new Date(),
      });
    }
  } catch (error) {
    console.error('Error saving weekly report:', error);
    throw error;
  }
}

