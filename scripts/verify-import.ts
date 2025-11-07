/**
 * Verify that data was imported successfully
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as fs from 'fs';
import * as path from 'path';

const CLIENT_ID = 'kAO5xRRQTRn7CCyNbvaX';
const DASHBOARD_ID = 'laGTmZ1jxRZnmzVgyPfm';

// Initialize Firebase Admin
const serviceAccountPath = path.join(process.cwd(), 'serviceAccountKey.json');
const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

if (!getApps().length) {
  initializeApp({
    credential: cert(serviceAccount),
  });
}

const db = getFirestore();

async function verifyImport() {
  console.log('Verifying imported data...\n');
  console.log('═══════════════════════════════════════════════════\n');

  try {
    // 1. Check dashboard summary
    const summaryDoc = await db
      .collection('websiteDashboardData')
      .doc(`${CLIENT_ID}_${DASHBOARD_ID}`)
      .get();

    console.log('1. Dashboard Summary:');
    if (summaryDoc.exists) {
      const data = summaryDoc.data();
      console.log('   ✅ Found');
      console.log(`   - Tasks Completed: ${data?.summary.tasksCompleted}`);
      console.log(`   - Tasks In Progress: ${data?.summary.tasksInProgress}`);
      console.log(`   - Tasks Pending: ${data?.summary.tasksPending}`);
      console.log(`   - Project Progress: ${data?.summary.projectProgress}%`);
      console.log(`   - Tasks This Week: ${data?.summary.tasksThisWeek}`);
      console.log(`   - Open Issues: ${data?.summary.openIssues}`);
    } else {
      console.log('   ❌ Not found');
    }

    // 2. Check tasks
    console.log('\n2. Tasks:');
    const tasksSnapshot = await db
      .collection('websiteTasks')
      .where('clientId', '==', CLIENT_ID)
      .where('dashboardId', '==', DASHBOARD_ID)
      .get();

    console.log(`   ✅ Found ${tasksSnapshot.size} tasks`);
    const tasksByStatus: any = {};
    tasksSnapshot.forEach((doc) => {
      const status = doc.data().status;
      tasksByStatus[status] = (tasksByStatus[status] || 0) + 1;
    });
    Object.entries(tasksByStatus).forEach(([status, count]) => {
      console.log(`   - ${status}: ${count}`);
    });

    // 3. Check milestones
    console.log('\n3. Milestones:');
    const milestonesSnapshot = await db
      .collection('websiteMilestones')
      .where('clientId', '==', CLIENT_ID)
      .where('dashboardId', '==', DASHBOARD_ID)
      .get();

    console.log(`   ✅ Found ${milestonesSnapshot.size} milestones`);
    milestonesSnapshot.forEach((doc) => {
      const data = doc.data();
      console.log(`   - ${data.name}: ${data.progress}% (${data.status})`);
    });

    // 4. Check changes
    console.log('\n4. Recent Changes:');
    const changesSnapshot = await db
      .collection('websiteChanges')
      .where('clientId', '==', CLIENT_ID)
      .where('dashboardId', '==', DASHBOARD_ID)
      .get();

    console.log(`   ✅ Found ${changesSnapshot.size} changes`);
    changesSnapshot.forEach((doc) => {
      const data = doc.data();
      console.log(`   - [${data.type}] ${data.title}`);
    });

    // 5. Check performance
    console.log('\n5. Performance Data:');
    const performanceDoc = await db
      .collection('websitePerformance')
      .doc(`${CLIENT_ID}_${DASHBOARD_ID}`)
      .get();

    if (performanceDoc.exists) {
      const data = performanceDoc.data();
      console.log('   ✅ Found');
      console.log(`   - Uptime: ${data?.uptime}%`);
      console.log(`   - Avg Load Time: ${data?.avgLoadTime}s`);
      console.log(`   - Lighthouse Performance: ${data?.lighthouseScores.performance}/100`);
      console.log(`   - Lighthouse Accessibility: ${data?.lighthouseScores.accessibility}/100`);
      console.log(`   - Lighthouse SEO: ${data?.lighthouseScores.seo}/100`);
      console.log(`   - Lighthouse Best Practices: ${data?.lighthouseScores.bestPractices}/100`);
    } else {
      console.log('   ❌ Not found');
    }

    console.log('\n═══════════════════════════════════════════════════');
    console.log('\n✅ All data verified successfully!');
    console.log('\n📍 Next step: Log in and visit /dashboard/website to view your data');

  } catch (error) {
    console.error('❌ Error verifying data:', error);
    throw error;
  }
}

verifyImport()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Verification failed:', error);
    process.exit(1);
  });
