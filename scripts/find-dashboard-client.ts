/**
 * Helper script to find the client ID for a dashboard
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as fs from 'fs';
import * as path from 'path';

const DASHBOARD_ID = 'laGTmZ1jxRZnmzVgyPfm';

// Initialize Firebase Admin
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

async function findDashboardClient() {
  try {
    console.log(`Searching for dashboard: ${DASHBOARD_ID}\n`);

    // Get all clients
    const clientsSnapshot = await db.collection('clients').get();

    if (clientsSnapshot.empty) {
      console.log('❌ No clients found in database');
      return null;
    }

    console.log(`Found ${clientsSnapshot.size} client(s)\n`);

    // Search through each client's dashboards
    for (const clientDoc of clientsSnapshot.docs) {
      const clientId = clientDoc.id;
      const clientData = clientDoc.data();

      console.log(`Checking client: ${clientId} (${clientData.clientName || 'Unnamed'})`);

      const dashboardRef = db
        .collection('clients')
        .doc(clientId)
        .collection('dashboards')
        .doc(DASHBOARD_ID);

      const dashboardDoc = await dashboardRef.get();

      if (dashboardDoc.exists) {
        const dashboardData = dashboardDoc.data();
        console.log('\n✅ Dashboard found!');
        console.log('─────────────────────────────────────');
        console.log(`Client ID: ${clientId}`);
        console.log(`Client Name: ${clientData.clientName || 'N/A'}`);
        console.log(`Dashboard ID: ${DASHBOARD_ID}`);
        console.log(`Dashboard Type: ${dashboardData?.type || 'N/A'}`);
        console.log(`Platform: ${dashboardData?.platform || 'N/A'}`);
        console.log(`Platform Page Name: ${dashboardData?.platformPageName || 'N/A'}`);
        console.log('─────────────────────────────────────\n');
        return { clientId, clientData, dashboardData };
      }
    }

    console.log('\n❌ Dashboard not found in any client');
    return null;

  } catch (error) {
    console.error('❌ Error searching for dashboard:', error);
    throw error;
  }
}

findDashboardClient()
  .then((result) => {
    if (result) {
      console.log('✅ Use these values in the import script:');
      console.log(`   CLIENT_ID = '${result.clientId}'`);
      console.log(`   DASHBOARD_ID = '${DASHBOARD_ID}'`);
    }
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Script failed:', error);
    process.exit(1);
  });
