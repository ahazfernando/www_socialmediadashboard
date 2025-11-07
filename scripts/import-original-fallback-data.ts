/**
 * Import the original fallback data to Firestore
 * This matches the data that was previously hardcoded in the component
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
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

// ============================================
// Original Fallback Data (from page.tsx)
// ============================================

const websiteDashboardData = {
  clientId: CLIENT_ID,
  dashboardId: DASHBOARD_ID,
  summary: {
    tasksCompleted: 47,
    tasksInProgress: 8,
    tasksPending: 12,
    projectProgress: 68,
    tasksThisWeek: 5,
    openIssues: 3,
  },
  previousSummary: {
    tasksCompleted: 42,
    tasksInProgress: 10,
    tasksPending: 15,
    projectProgress: 62,
    tasksThisWeek: 3,
    openIssues: 5,
  },
  updatedAt: Timestamp.now(),
};

const websiteTasks = [
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    title: 'Homepage redesign',
    status: 'done',
    priority: 'high',
    assignee: 'Design Team',
    completedDate: '2025-01-10',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    title: 'API integration',
    status: 'in-progress',
    priority: 'high',
    assignee: 'Dev Team',
    progress: 60,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    title: 'Mobile responsiveness',
    status: 'in-progress',
    priority: 'medium',
    assignee: 'Dev Team',
    progress: 40,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    title: 'SEO optimization',
    status: 'todo',
    priority: 'medium',
    assignee: 'Marketing Team',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    title: 'Payment gateway',
    status: 'blocked',
    priority: 'urgent',
    assignee: 'Dev Team',
    blocker: 'Waiting for API credentials',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    title: 'User dashboard',
    status: 'in-progress',
    priority: 'high',
    assignee: 'Dev Team',
    progress: 80,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    title: 'Email notifications',
    status: 'todo',
    priority: 'low',
    assignee: 'Backend Team',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    title: 'Analytics integration',
    status: 'done',
    priority: 'medium',
    assignee: 'Dev Team',
    completedDate: '2025-01-05',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
];

const websiteMilestones = [
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    name: 'Design Phase',
    progress: 100,
    status: 'completed',
    dueDate: '2025-01-15',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    name: 'Development Phase',
    progress: 75,
    status: 'in-progress',
    dueDate: '2025-02-28',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    name: 'Testing & QA',
    progress: 30,
    status: 'in-progress',
    dueDate: '2025-03-15',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    name: 'Launch',
    progress: 0,
    status: 'pending',
    dueDate: '2025-03-31',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
];

const websiteChanges = [
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    type: 'feature',
    title: 'User authentication system',
    date: '2025-01-12',
    description: 'Implemented secure login and registration',
    createdAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    type: 'improvement',
    title: 'Database query optimization',
    date: '2025-01-10',
    description: 'Improved page load times by 40%',
    createdAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    type: 'bugfix',
    title: 'Fixed mobile menu overlay',
    date: '2025-01-08',
    description: 'Resolved z-index issue on mobile devices',
    createdAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    type: 'deployment',
    title: 'Version 2.1.0 deployed',
    date: '2025-01-07',
    description: 'New features and performance improvements',
    createdAt: Timestamp.now(),
  },
];

const websitePerformance = {
  uptime: 99.9,
  avgLoadTime: 1.2,
  lighthouseScores: {
    performance: 95,
    accessibility: 92,
    seo: 88,
    bestPractices: 90,
  },
  updatedAt: Timestamp.now(),
};

// ============================================
// Clear and Import Functions
// ============================================

async function clearExistingData() {
  console.log('Clearing existing data...\n');

  try {
    // Clear tasks
    const tasksSnapshot = await db
      .collection('websiteTasks')
      .where('clientId', '==', CLIENT_ID)
      .where('dashboardId', '==', DASHBOARD_ID)
      .get();

    if (!tasksSnapshot.empty) {
      const deleteBatch = db.batch();
      tasksSnapshot.docs.forEach((doc) => {
        deleteBatch.delete(doc.ref);
      });
      await deleteBatch.commit();
      console.log(`   ✓ Deleted ${tasksSnapshot.size} existing tasks`);
    }

    // Clear milestones
    const milestonesSnapshot = await db
      .collection('websiteMilestones')
      .where('clientId', '==', CLIENT_ID)
      .where('dashboardId', '==', DASHBOARD_ID)
      .get();

    if (!milestonesSnapshot.empty) {
      const deleteBatch = db.batch();
      milestonesSnapshot.docs.forEach((doc) => {
        deleteBatch.delete(doc.ref);
      });
      await deleteBatch.commit();
      console.log(`   ✓ Deleted ${milestonesSnapshot.size} existing milestones`);
    }

    // Clear changes
    const changesSnapshot = await db
      .collection('websiteChanges')
      .where('clientId', '==', CLIENT_ID)
      .where('dashboardId', '==', DASHBOARD_ID)
      .get();

    if (!changesSnapshot.empty) {
      const deleteBatch = db.batch();
      changesSnapshot.docs.forEach((doc) => {
        deleteBatch.delete(doc.ref);
      });
      await deleteBatch.commit();
      console.log(`   ✓ Deleted ${changesSnapshot.size} existing changes`);
    }

    console.log('');
  } catch (error) {
    console.error('Error clearing data:', error);
    throw error;
  }
}

async function importData() {
  try {
    console.log('Starting import of original fallback data...\n');
    console.log('═══════════════════════════════════════════════════\n');

    // Clear existing data first
    await clearExistingData();

    // 1. Import Dashboard Summary
    console.log('1. Importing dashboard summary...');
    const summaryDocId = `${CLIENT_ID}_${DASHBOARD_ID}`;
    await db.collection('websiteDashboardData').doc(summaryDocId).set(websiteDashboardData);
    console.log('   ✓ Dashboard summary imported\n');

    // 2. Import Tasks
    console.log('2. Importing tasks...');
    const taskBatch = db.batch();
    for (const task of websiteTasks) {
      const taskRef = db.collection('websiteTasks').doc();
      taskBatch.set(taskRef, task);
    }
    await taskBatch.commit();
    console.log(`   ✓ ${websiteTasks.length} tasks imported\n`);

    // 3. Import Milestones
    console.log('3. Importing milestones...');
    const milestoneBatch = db.batch();
    for (const milestone of websiteMilestones) {
      const milestoneRef = db.collection('websiteMilestones').doc();
      milestoneBatch.set(milestoneRef, milestone);
    }
    await milestoneBatch.commit();
    console.log(`   ✓ ${websiteMilestones.length} milestones imported\n`);

    // 4. Import Changes
    console.log('4. Importing recent changes...');
    const changeBatch = db.batch();
    for (const change of websiteChanges) {
      const changeRef = db.collection('websiteChanges').doc();
      changeBatch.set(changeRef, change);
    }
    await changeBatch.commit();
    console.log(`   ✓ ${websiteChanges.length} changes imported\n`);

    // 5. Import Performance
    console.log('5. Importing performance data...');
    const performanceDocId = `${CLIENT_ID}_${DASHBOARD_ID}`;
    await db.collection('websitePerformance').doc(performanceDocId).set(websitePerformance);
    console.log('   ✓ Performance data imported\n');

    console.log('═══════════════════════════════════════════════════');
    console.log('\n✅ All original fallback data imported successfully!\n');
    console.log('Summary:');
    console.log(`  - Client ID: ${CLIENT_ID}`);
    console.log(`  - Dashboard ID: ${DASHBOARD_ID}`);
    console.log(`  - Tasks: ${websiteTasks.length}`);
    console.log(`  - Milestones: ${websiteMilestones.length}`);
    console.log(`  - Changes: ${websiteChanges.length}`);
    console.log('\n📍 You can now view this data in your website dashboard at /dashboard/website');

  } catch (error) {
    console.error('❌ Error importing data:', error);
    throw error;
  }
}

// ============================================
// Run Import
// ============================================
importData()
  .then(() => {
    console.log('\n✅ Import completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Import failed:', error);
    process.exit(1);
  });
