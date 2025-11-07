# Social Media Analytics Dashboard

A scalable, multi-tenant social media analytics dashboard for marketing agencies. Built with Next.js 16, Firebase, and Recharts.

## Features

- ✅ Multi-tenant architecture (clients and admins)
- ✅ Firebase Authentication
- ✅ Firestore database for data storage
- ✅ CSV upload and processing (Meta Business Suite exports)
- ✅ Weekly non-destructive data snapshots
- ✅ Interactive dashboards with KPIs, charts, and tables
- ✅ Support for multiple platforms (Facebook initially, extensible)

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Database:** Google Firestore
- **Authentication:** Firebase Authentication
- **UI Components:** Custom components (shadcn/ui style)
- **Charts:** Recharts
- **CSV Parsing:** PapaParse

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Firebase

1. Create a Firebase project at https://console.firebase.google.com/
2. Enable Authentication (Email/Password)
3. Create a Firestore database
4. Copy your Firebase config to `.env.local`:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### 3. Initialize Firestore Collections

Create the following collections in Firestore:

- `/users` - User accounts
- `/clients` - Client organizations
- `/clients/{clientId}/dashboards` - Client dashboards
- `/clients/{clientId}/dashboards/{dashboardId}/weeklyReports` - Weekly reports

### 4. Create Initial Data

**Create a Client:**
```javascript
// In Firestore console or via script
{
  clientName: "We Will Australia"
}
```

**Create a Dashboard:**
```javascript
// Path: /clients/{clientId}/dashboards/{dashboardId}
{
  platform: "facebook",
  platformPageName: "We Will Australia",
  platformPageId: "61574790583602"
}
```

**Create a User:**
```javascript
// Path: /users/{userId}
{
  email: "admin@example.com",
  displayName: "Admin User",
  role: "admin" // or "client"
  clientId: "client_abc" // Only for clients
}
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
/app
  /api
    /upload          # CSV upload endpoint
  /admin
    /upload          # Admin upload page
  /dashboard         # Client dashboard
  /login             # Authentication page
/lib
  /firebase          # Firebase config, auth, firestore utilities
  /types             # TypeScript types
  /utils             # CSV parser utilities
/components
  /auth              # Authentication components
  /dashboard         # Dashboard components (charts, KPIs, tables)
  /ui                # UI components (Card, Button, Table, Select)
```

## CSV Upload Format

The admin upload expects 7 CSV files:

1. **Posts CSV** - Main file with date range in filename (e.g., `Oct-27-2025_Nov-01-2025_Posts.csv`)
2. **Views CSV** - Daily views data
3. **Viewers CSV** - Daily viewers data
4. **Interactions CSV** - Daily interactions data
5. **Follows CSV** - Daily follows data
6. **Link Clicks CSV** - Daily link clicks data
7. **Visits CSV** - Daily visits data

### CSV Format Requirements

**Daily CSVs** should have:
- `Date` column (or `date`)
- `Primary` column (or `primary`) with numeric values

**Posts CSV** should have columns:
- `Post ID`
- `Title`
- `Permalink`
- `Publish time`
- `Views`
- `Reach`
- `Reactions`
- `Comments`
- `Shares`
- `Total clicks`
- `Link Clicks` (optional, defaults to 0)
- `Matched Audience Targeting Consumption (Photo Click)`
- `Other Clicks`

## Dashboard Features

### KPI Cards
- Total Views
- Page Visits
- New Follows
- Interactions
- Link Clicks
- Week-over-week percentage change

### Charts
1. **Weekly Overview** - Line chart showing trends over time
2. **Daily Performance** - Bar chart with toggleable metrics
3. **Follower Growth** - Area chart showing new followers per week

### Post Performance Table
- Flattened list of all posts across all reports
- Sortable columns with metrics
- Direct links to posts

## User Roles

### Admin
- Can view all clients
- Can upload weekly CSV reports
- Access to `/admin/upload` page

### Client
- Can view their own dashboards
- Access to analytics and metrics
- View historical data and trends

## Development

### Adding New Platforms

To add support for new platforms (Instagram, TikTok, etc.):

1. Update `Dashboard` type in `lib/types/firestore.ts`:
```typescript
platform: 'facebook' | 'instagram' | 'tiktok' | 'linkedin';
```

2. Extend CSV parser if needed
3. Update dashboard UI components

### Firestore Security Rules

Set up Firestore security rules to protect data:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /clients/{clientId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
      
      match /dashboards/{dashboardId} {
        allow read: if request.auth != null;
        allow write: if request.auth != null && 
          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
        
        match /weeklyReports/{reportId} {
          allow read: if request.auth != null;
          allow write: if request.auth != null && 
            get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
        }
      }
    }
  }
}
```

## License

MIT
