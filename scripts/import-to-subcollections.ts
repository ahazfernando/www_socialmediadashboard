/**
 * Import data to subcollection paths under the dashboard
 * Path: clients/{clientId}/dashboards/{dashboardId}/[subcollections]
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

// Original Fallback Data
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
  { title: 'Homepage redesign', status: 'done', priority: 'high', assignee: 'Design Team', completedDate: '2025-01-10' },
  { title: 'API integration', status: 'in-progress', priority: 'high', assignee: 'Dev Team', progress: 60 },
  { title: 'Mobile responsiveness', status: 'in-progress', priority: 'medium', assignee: 'Dev Team', progress: 40 },
  { title: 'SEO optimization', status: 'todo', priority: 'medium', assignee: 'Marketing Team' },
  { title: 'Payment gateway', status: 'blocked', priority: 'urgent', assignee: 'Dev Team', blocker: 'Waiting for API credentials' },
  { title: 'User dashboard', status: 'in-progress', priority: 'high', assignee: 'Dev Team', progress: 80 },
  { title: 'Email notifications', status: 'todo', priority: 'low', assignee: 'Backend Team' },
  { title: 'Analytics integration', status: 'done', priority: 'medium', assignee: 'Dev Team', completedDate: '2025-01-05' },
];

const websiteMilestones = [
  { name: 'Design Phase', progress: 100, status: 'completed', dueDate: '2025-01-15' },
  { name: 'Development Phase', progress: 75, status: 'in-progress', dueDate: '2025-02-28' },
  { name: 'Testing & QA', progress: 30, status: 'in-progress', dueDate: '2025-03-15' },
  { name: 'Launch', progress: 0, status: 'pending', dueDate: '2025-03-31' },
];

const websiteChanges = [
  { type: 'feature', title: 'User authentication system', date: '2025-01-12', description: 'Implemented secure login and registration' },
  { type: 'improvement', title: 'Database query optimization', date: '2025-01-10', description: 'Improved page load times by 40%' },
  { type: 'bugfix', title: 'Fixed mobile menu overlay', date: '2025-01-08', description: 'Resolved z-index issue on mobile devices' },
  { type: 'deployment', title: 'Version 2.1.0 deployed', date: '2025-01-07', description: 'New features and performance improvements' },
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

async function importData() {
  try {
    console.log('Starting import to subcollections...\n');
    console.log('═══════════════════════════════════════════════════\n');

    const dashboardPath = `clients/${CLIENT_ID}/dashboards/${DASHBOARD_ID}`;
    console.log(`Dashboard Path: ${dashboardPath}\n`);

    // 1. Import Dashboard Summary
    console.log('1. Importing dashboard summary...');
    await db
      .doc(`${dashboardPath}/websiteDashboardData/summary`)
      .set(websiteDashboardData);
    console.log('   ✓ Dashboard summary imported\n');

    // 2. Import Tasks
    console.log('2. Importing tasks...');
    const tasksCollection = db.collection(`${dashboardPath}/websiteTasks`);
    for (const task of websiteTasks) {
      await tasksCollection.add({
        ...task,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
    }
    console.log(`   ✓ ${websiteTasks.length} tasks imported\n`);

    // 3. Import Milestones
    console.log('3. Importing milestones...');
    const milestonesCollection = db.collection(`${dashboardPath}/websiteMilestones`);
    for (const milestone of websiteMilestones) {
      await milestonesCollection.add({
        ...milestone,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
    }
    console.log(`   ✓ ${websiteMilestones.length} milestones imported\n`);

    // 4. Import Changes
    console.log('4. Importing recent changes...');
    const changesCollection = db.collection(`${dashboardPath}/websiteChanges`);
    for (const change of websiteChanges) {
      await changesCollection.add({
        ...change,
        createdAt: Timestamp.now(),
      });
    }
    console.log(`   ✓ ${websiteChanges.length} changes imported\n`);

    // 5. Import Performance
    console.log('5. Importing performance data...');
    await db
      .doc(`${dashboardPath}/websitePerformance/performance`)
      .set(websitePerformance);
    console.log('   ✓ Performance data imported\n');

    console.log('═══════════════════════════════════════════════════');
    console.log('\n✅ All data imported to subcollections successfully!\n');
    console.log('Data Location:');
    console.log(`  Path: ${dashboardPath}`);
    console.log(`  - websiteDashboardData/summary`);
    console.log(`  - websiteTasks/ (${websiteTasks.length} documents)`);
    console.log(`  - websiteMilestones/ (${websiteMilestones.length} documents)`);
    console.log(`  - websiteChanges/ (${websiteChanges.length} documents)`);
    console.log(`  - websitePerformance/performance`);
    console.log('\n📍 You can now view this data in your website dashboard at /dashboard/website');

  } catch (error) {
    console.error('❌ Error importing data:', error);
    throw error;
  }
}

importData()
  .then(() => {
    console.log('\n✅ Import completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Import failed:', error);
    process.exit(1);
  });
