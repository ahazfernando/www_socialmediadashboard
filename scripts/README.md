# Website Dashboard Data Import Script

This script helps you quickly populate your Firestore database with sample website dashboard data.

## Prerequisites

Before running this script, ensure:

1. **Firebase Admin SDK is configured** - Check that your `.env.local` has:
   ```
   FIREBASE_PROJECT_ID=your-project-id
   FIREBASE_CLIENT_EMAIL=your-client-email
   FIREBASE_PRIVATE_KEY=your-private-key
   ```

2. **You have a client** in the `clients` collection

3. **You have a website dashboard** for that client:
   - Path: `clients/{clientId}/dashboards/{dashboardId}`
   - Must have `type: "website-development"`

## How to Use

### Step 1: Find Your IDs

Get your client ID and dashboard ID from Firestore Console:

1. Go to Firebase Console → Firestore Database
2. Find your client in the `clients` collection
3. Find your dashboard in `clients/{clientId}/dashboards`
4. Copy both IDs

### Step 2: Update the Script

Open `scripts/import-website-dashboard-data.ts` and update lines 15-16:

```typescript
const CLIENT_ID = 'your_actual_client_id';
const DASHBOARD_ID = 'your_actual_dashboard_id';
```

### Step 3: Install tsx (if needed)

```bash
npm install -D tsx
```

### Step 4: Run the Import

```bash
npx tsx scripts/import-website-dashboard-data.ts
```

## What Gets Imported

The script will create:

| Collection | Documents | Description |
|------------|-----------|-------------|
| `websiteDashboardData` | 1 | Summary metrics (KPI cards) |
| `websiteTasks` | 8 | Sample project tasks |
| `websiteMilestones` | 4 | Project milestones |
| `websiteChanges` | 4 | Recent changes/deployments |
| `websitePerformance` | 1 | Performance metrics |

## Sample Data Overview

### Tasks (8 total)
- ✅ 2 completed tasks
- 🔄 3 in-progress tasks (with progress %)
- 📋 2 pending tasks
- 🚫 1 blocked task

### Milestones (4 total)
- Design Phase: 100% complete
- Development Phase: 75% complete
- Testing & QA: 30% complete
- Launch: 0% pending

### KPI Summary
- Tasks Completed: 47
- In Progress: 8
- Pending: 12
- Project Progress: 68%
- Tasks This Week: 5
- Open Issues: 3

### Performance Metrics
- Uptime: 99.9%
- Avg Load Time: 1.2s
- Lighthouse Scores: 95/92/88/90

## Verifying the Import

After running the script:

1. Log in to your application as a client
2. Navigate to `/dashboard/website`
3. You should see:
   - KPI cards with numbers
   - 4 milestones in Project Overview tab
   - 8 tasks in Tasks & Timeline tab
   - 4 recent changes in Project Overview tab
   - Performance metrics in Performance tab

## Troubleshooting

### Error: "Please update CLIENT_ID and DASHBOARD_ID"
- You forgot to update the IDs in the script
- Update lines 15-16 with your actual IDs

### Error: "Firebase is not configured"
- Check your `.env.local` file
- Ensure all Firebase environment variables are set

### No data appears in dashboard
- Verify the client ID matches your logged-in user's `clientId`
- Check Firestore security rules aren't blocking reads
- Verify the dashboard type is `"website-development"`

### Permission denied
- Ensure your Firebase Admin credentials have write access
- Check that you're using the admin SDK, not client SDK

## Customizing the Data

To customize the sample data, edit the data arrays in `import-website-dashboard-data.ts`:

```typescript
// Add more tasks
const websiteTasks = [
  {
    clientId: CLIENT_ID,
    dashboardId: DASHBOARD_ID,
    title: 'Your custom task',
    status: 'todo',
    priority: 'high',
    assignee: 'Your Team',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  // ... more tasks
];
```

## Clearing Data

To remove imported data, you can:

1. **Manual deletion**: Delete documents from Firebase Console
2. **Soft delete**: The app supports soft deletes via `deletedAt` field
3. **Script**: Create a cleanup script (not included)

## Next Steps

After importing sample data:

1. Test the website dashboard UI
2. Customize the data to match your project
3. Set up admin tools to manage this data
4. Configure Firestore security rules for production

## Need Help?

- Review `WEBSITE_DASHBOARD_DATABASE_STRUCTURE.md` for full schema
- Check `WEBSITE_DASHBOARD_SAMPLE_DATA.json` for JSON format
- Test the dashboard at `/dashboard/website`
