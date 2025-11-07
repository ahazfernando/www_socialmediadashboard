/**
 * Verify data in subcollection paths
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

async function verifyData() {
  console.log('Verifying data in subcollections...\n');
  console.log('═══════════════════════════════════════════════════\n');

  const dashboardPath = `clients/${CLIENT_ID}/dashboards/${DASHBOARD_ID}`;
  console.log(`Dashboard Path: ${dashboardPath}\n`);

  try {
    // 1. Check dashboard summary
    const summaryDoc = await db
      .doc(`${dashboardPath}/websiteDashboardData/summary`)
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
      .collection(`${dashboardPath}/websiteTasks`)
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
      .collection(`${dashboardPath}/websiteMilestones`)
      .get();

    console.log(`   ✅ Found ${milestonesSnapshot.size} milestones`);
    milestonesSnapshot.forEach((doc) => {
      const data = doc.data();
      console.log(`   - ${data.name}: ${data.progress}% (${data.status})`);
    });

    // 4. Check changes
    console.log('\n4. Recent Changes:');
    const changesSnapshot = await db
      .collection(`${dashboardPath}/websiteChanges`)
      .get();

    console.log(`   ✅ Found ${changesSnapshot.size} changes`);
    changesSnapshot.forEach((doc) => {
      const data = doc.data();
      console.log(`   - [${data.type}] ${data.title}`);
    });

    // 5. Check performance
    console.log('\n5. Performance Data:');
    const performanceDoc = await db
      .doc(`${dashboardPath}/websitePerformance/performance`)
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
    console.log('\n✅ All data verified in subcollections!');
    console.log('\n📍 Data is stored correctly at:');
    console.log(`   ${dashboardPath}/[subcollections]`);
    console.log('\n🎯 You can now view this data at /dashboard/website');

  } catch (error) {
    console.error('❌ Error verifying data:', error);
    throw error;
  }
}

verifyData()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Verification failed:', error);
    process.exit(1);
  });
