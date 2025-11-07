# Website Dashboard Database Structure

## Overview
The website dashboard system uses Firestore to store and manage all project data including tasks, milestones, changes, and performance metrics.

## Database Collections

### 1. `websiteDashboardData`
**Document ID Format:** `{clientId}_{dashboardId}`

Stores summary statistics for the website dashboard.

```typescript
{
  clientId: string;
  dashboardId: string;
  summary: {
    tasksCompleted: number;
    tasksInProgress: number;
    tasksPending: number;
    projectProgress: number;      // 0-100
    tasksThisWeek: number;
    openIssues: number;
  };
  updatedAt: Timestamp;
}
```

### 2. `websiteTasks`
Stores individual tasks for the website project.

```typescript
{
  id: string;                    // Auto-generated
  clientId: string;
  dashboardId: string;
  title: string;
  status: 'todo' | 'in-progress' | 'done' | 'blocked';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignee: string;              // Team name or person
  progress?: number;             // 0-100 (for in-progress tasks)
  completedDate?: string;        // ISO date string
  blocker?: string;              // Reason if blocked
  createdAt: Timestamp;
  updatedAt: Timestamp;
  deletedAt?: Timestamp;         // Soft delete
}
```

### 3. `websiteMilestones`
Stores project milestones and phases.

```typescript
{
  id: string;                    // Auto-generated
  clientId: string;
  dashboardId: string;
  name: string;                  // e.g., "Design Phase", "Development"
  progress: number;              // 0-100
  status: 'pending' | 'in-progress' | 'completed';
  dueDate: string;               // ISO date string
  createdAt: Timestamp;
  updatedAt: Timestamp;
  deletedAt?: Timestamp;         // Soft delete
}
```

### 4. `websiteChanges`
Stores recent changes and updates to the website.

```typescript
{
  id: string;                    // Auto-generated
  clientId: string;
  dashboardId: string;
  type: 'feature' | 'improvement' | 'bugfix' | 'deployment';
  title: string;
  date: string;                  // ISO date string
  description: string;
  createdAt: Timestamp;
  deletedAt?: Timestamp;         // Soft delete
}
```

### 5. `websitePerformance`
**Document ID Format:** `{clientId}_{dashboardId}`

Stores performance metrics and lighthouse scores.

```typescript
{
  uptime: number;                // Percentage (e.g., 99.9)
  avgLoadTime: number;           // Seconds (e.g., 1.2)
  lighthouseScores: {
    performance: number;         // 0-100
    accessibility: number;       // 0-100
    seo: number;                 // 0-100
    bestPractices: number;       // 0-100
  };
  updatedAt: Timestamp;
}
```

## Required Firestore Indexes

Add these composite indexes to `firestore.indexes.json`:

```json
{
  "collectionGroup": "websiteTasks",
  "queryScope": "COLLECTION",
  "fields": [
    { "fieldPath": "clientId", "order": "ASCENDING" },
    { "fieldPath": "dashboardId", "order": "ASCENDING" },
    { "fieldPath": "createdAt", "order": "DESCENDING" }
  ]
},
{
  "collectionGroup": "websiteMilestones",
  "queryScope": "COLLECTION",
  "fields": [
    { "fieldPath": "clientId", "order": "ASCENDING" },
    { "fieldPath": "dashboardId", "order": "ASCENDING" },
    { "fieldPath": "dueDate", "order": "ASCENDING" }
  ]
},
{
  "collectionGroup": "websiteChanges",
  "queryScope": "COLLECTION",
  "fields": [
    { "fieldPath": "clientId", "order": "ASCENDING" },
    { "fieldPath": "dashboardId", "order": "ASCENDING" },
    { "fieldPath": "date", "order": "DESCENDING" }
  ]
}
```

## Required Firestore Security Rules

Add these rules to `firestore.rules`:

```javascript
// Website Dashboard Data
match /websiteDashboardData/{docId} {
  allow read: if isAuthenticated() && (
    isAdmin() ||
    (isClient() && docId == getUserData().clientId + '_' + request.path[0][1])
  );
  allow write: if isAdmin();
}

// Website Tasks
match /websiteTasks/{taskId} {
  allow read: if isAuthenticated() && (
    isAdmin() ||
    (isClient() && resource.data.clientId == getUserData().clientId)
  );
  allow write: if isAdmin();
}

// Website Milestones
match /websiteMilestones/{milestoneId} {
  allow read: if isAuthenticated() && (
    isAdmin() ||
    (isClient() && resource.data.clientId == getUserData().clientId)
  );
  allow write: if isAdmin();
}

// Website Changes
match /websiteChanges/{changeId} {
  allow read: if isAuthenticated() && (
    isAdmin() ||
    (isClient() && resource.data.clientId == getUserData().clientId)
  );
  allow write: if isAdmin();
}

// Website Performance
match /websitePerformance/{docId} {
  allow read: if isAuthenticated() && (
    isAdmin() ||
    (isClient() && docId == getUserData().clientId + '_' + request.path[0][1])
  );
  allow write: if isAdmin();
}
```

## Data Flow

### Admin Creates/Updates Data:
1. Admin selects client and website dashboard
2. Admin adds/edits tasks, milestones, changes, or performance data
3. Data is saved to Firestore
4. Summary statistics are automatically recalculated

### Client Views Dashboard:
1. Client logs in and selects website dashboard
2. Dashboard fetches all data from Firestore
3. Real-time updates when admin makes changes
4. Client can create support tickets for specific tasks

## Summary Calculation

The `summary` object in `websiteDashboardData` is calculated based on tasks:

- **tasksCompleted**: Count of tasks with `status === 'done'`
- **tasksInProgress**: Count of tasks with `status === 'in-progress'`
- **tasksPending**: Count of tasks with `status === 'todo'`
- **projectProgress**: Average progress of all milestones
- **tasksThisWeek**: Count of tasks with `completedDate` within last 7 days
- **openIssues**: Count of tasks with `status === 'blocked'`

## Migration from Hardcoded Data

Current hardcoded data in `/app/dashboard/website/page.tsx` should be migrated to Firestore:

1. Use the admin interface to input all existing tasks
2. Add all milestones with current progress
3. Add recent changes/updates
4. Input performance metrics
5. Remove hardcoded data from the component

## Admin Interface Features

The admin management page (`/admin/manage-website`) should provide:

1. **Client & Dashboard Selection**
2. **Tasks Management**
   - Add/Edit/Delete tasks
   - Update status, priority, assignee
   - Track progress for in-progress tasks
3. **Milestones Management**
   - Add/Edit/Delete milestones
   - Update progress and status
4. **Changes Log**
   - Add recent changes
   - Categorize by type
5. **Performance Metrics**
   - Update lighthouse scores
   - Update uptime and load time
6. **Summary Dashboard**
   - Auto-calculated statistics
   - Quick overview

## Deployment Steps

1. Update `firestore.indexes.json` with new indexes
2. Update `firestore.rules` with new security rules
3. Deploy: `firebase deploy --only firestore:indexes,firestore:rules`
4. Wait for indexes to build (5-10 minutes)
5. Test admin interface
6. Migrate hardcoded data
7. Update client dashboard to fetch from Firestore
