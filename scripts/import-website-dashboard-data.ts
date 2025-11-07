/**
 * Script to import sample website dashboard data into Firestore
 *
 * Usage:
 * 1. Update CLIENT_ID and DASHBOARD_ID constants below
 * 2. Run: npx tsx scripts/import-website-dashboard-data.ts
 *
 * Prerequisites:
 * - Ensure the client exists in Firestore
 * - Ensure a dashboard with type "website-development" exists for this client
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import * as fs from 'fs';
import * as path from 'path';

// ============================================
// CONFIGURATION - UPDATE THESE VALUES
// ============================================
const CLIENT_ID = 'kAO5xRRQTRn7CCyNbvaX';  // We Will Australia
const DASHBOARD_ID = 'laGTmZ1jxRZnmzVgyPfm';  // Website Development Dashboard

// ============================================
// Initialize Firebase Admin
// ============================================
const serviceAccountPath = path.join(process.cwd(), 'serviceAccountKey.json');

if (!fs.existsSync(serviceAccountPath)) {
  console.error('❌ serviceAccountKey.json not found!');
  console.error('Please ensure the file exists in the project root.');
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

if (!getApps().length) {
  initializeApp({
    credential: cert(serviceAccount),
  });
}

const db = getFirestore();

// ============================================
// Sample Data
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
    title: 'Payment gateway integration',
    status: 'blocked',
    priority: 'urgent',
    assignee: 'Dev Team',
    blocker: 'Waiting for API credentials from payment provider',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    title: 'User dashboard implementation',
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
    title: 'Email notification system',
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
    description: 'Implemented secure login and registration with email verification',
    createdAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    type: 'improvement',
    title: 'Database query optimization',
    date: '2025-01-10',
    description: 'Improved page load times by 40% through query optimization',
    createdAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    type: 'bugfix',
    title: 'Fixed mobile menu overlay',
    date: '2025-01-08',
    description: 'Resolved z-index issue causing menu to appear behind content',
    createdAt: Timestamp.now(),
  },
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    type: 'deployment',
    title: 'Version 2.1.0 deployed',
    date: '2025-01-07',
    description: 'Deployed new features and performance improvements',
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
// Import Functions
// ============================================

async function importData() {
  try {
    console.log('Starting data import...\n');

    // IDs are already configured
    console.log(`Using Client: ${CLIENT_ID}`);
    console.log(`Using Dashboard: ${DASHBOARD_ID}\n`);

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

    console.log('✅ All data imported successfully!\n');
    console.log('Summary:');
    console.log(`  - Client ID: ${CLIENT_ID}`);
    console.log(`  - Dashboard ID: ${DASHBOARD_ID}`);
    console.log(`  - Tasks: ${websiteTasks.length}`);
    console.log(`  - Milestones: ${websiteMilestones.length}`);
    console.log(`  - Changes: ${websiteChanges.length}`);
    console.log('\nYou can now view this data in your website dashboard!');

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
