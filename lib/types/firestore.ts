// Firestore Database Types

export type UserRole = 'client' | 'admin';

export interface User {
  email: string;
  displayName: string;
  role: UserRole;
  clientId?: string;
}

export interface Client {
  clientName: string;
  contactPersonFirstName?: string; // Contact person's first name for greetings
  createdAt?: Date;
  updatedAt?: Date;
}

export type DashboardType = 'marketing' | 'website-development';

export interface Dashboard {
  type: DashboardType; // Dashboard type: marketing or website-development
  platform: 'facebook' | 'instagram' | 'linkedin';
  platformPageName: string;
  platformPageId: string;
  createdAt?: Date;
}

export interface WeeklyReportSummary {
  totalViews: number;
  totalViewers?: number;
  totalReach?: number;
  totalInteractions: number;
  totalFollows: number;
  totalLinkClicks: number;
  totalVisits: number;
  totalVideoViews?: number;
}

export interface DailyData {
  date: string; // ISO date string
  views: number;
  viewers: number | null;
  reach: number | null;
  interactions: number;
  follows: number;
  linkClicks: number;
  visits: number;
  videoViews: number | null;
}

export interface Post {
  postId: string;
  text: string;
  permalink: string;
  publishTime: string; // ISO string
  views: number;
  videoViews?: number;
  reach: number;
  engagements: number; // Reactions + Comments + Shares
  reactions: number;
  comments: number;
  shares: number;
  totalClicks: number;
  linkClicks: number;
  photoClicks: number;
  otherClicks: number;
  secondsViewed?: number;
  averageSecondsViewed?: number;
  estimatedEarnings?: number;
  adCPM?: number;
  adImpressions?: number;
  cloudinaryMediaId?: string; // Cloudinary media ID for displaying images
}

export interface WeeklyReport {
  reportName: string;
  startDate: string; // ISO date string
  endDate: string; // ISO date string
  summary: WeeklyReportSummary;
  dailyData: DailyData[];
  posts: Post[];
  createdAt?: Date;
  uploadedBy?: string; // userId
}

// LinkedIn-specific types
export interface LinkedInDailyData {
  date: string; // ISO date string
  impressionsOrganic: number;
  impressionsSponsored: number;
  impressionsTotal: number;
  uniqueImpressionsOrganic: number;
  clicksOrganic: number;
  clicksSponsored: number;
  clicksTotal: number;
  reactionsOrganic: number;
  reactionsSponsored: number;
  reactionsTotal: number;
  commentsOrganic: number;
  commentsSponsored: number;
  commentsTotal: number;
  repostsOrganic: number;
  repostsSponsored: number;
  repostsTotal: number;
  engagementRateOrganic: number;
  engagementRateSponsored: number;
  engagementRateTotal: number;
  // Follower data
  sponsoredFollowers: number;
  organicFollowers: number;
  autoInvitedFollowers: number;
  totalFollowers: number;
  // Visitor data
  pageViewsDesktop: number;
  pageViewsMobile: number;
  pageViewsTotal: number;
  uniqueVisitorsDesktop: number;
  uniqueVisitorsMobile: number;
  uniqueVisitorsTotal: number;
}

export interface LinkedInWeeklyReportSummary {
  totalImpressions: number;
  totalOrganicImpressions: number;
  totalSponsoredImpressions: number;
  totalClicks: number;
  totalReactions: number;
  totalComments: number;
  totalReposts: number;
  totalEngagements: number; // reactions + comments + reposts
  averageEngagementRate: number;
  totalFollowers: number;
  totalOrganicFollowers: number;
  totalPageViews: number;
  totalUniqueVisitors: number;
}

export interface LinkedInWeeklyReport {
  reportName: string;
  startDate: string; // ISO date string
  endDate: string; // ISO date string
  summary: LinkedInWeeklyReportSummary;
  dailyData: LinkedInDailyData[];
  createdAt?: Date;
  uploadedBy?: string; // userId
}

// Communication/Ticket types
export type TicketStatus = 'open' | 'in-progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TicketCategory = 'bug' | 'feature-request' | 'content-change' | 'question' | 'other';

export interface Ticket {
  id?: string;
  clientId: string;
  dashboardId?: string; // Required: link ticket to specific dashboard
  dashboardType?: DashboardType; // Dashboard type for easier filtering
  title: string; // Ticket subject/title
  description: string; // Initial ticket description
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  createdBy: string; // userId of creator
  createdByName: string;
  createdByRole: 'admin' | 'client';
  assignedTo?: string; // userId of assigned admin
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
  closedAt?: Date;
}

export interface TicketMessage {
  id?: string;
  ticketId: string;
  senderId: string; // userId of sender
  senderName: string;
  senderRole: 'admin' | 'client';
  content: string;
  createdAt: Date;
  isInternal?: boolean; // For admin-only notes
}

// Legacy Message type for backward compatibility
export interface Message {
  id?: string;
  clientId: string;
  dashboardId?: string; // Optional: link message to specific dashboard
  dashboardType?: DashboardType; // Optional: categorize by dashboard type
  senderId: string; // userId of sender
  senderName: string;
  senderRole: 'admin' | 'client';
  content: string;
  createdAt: Date;
  readBy: string[]; // Array of userIds who have read the message
}

// Website Dashboard Types
export type TaskStatus = 'todo' | 'in-progress' | 'done' | 'blocked';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type MilestoneStatus = 'pending' | 'in-progress' | 'completed';
export type ChangeType = 'feature' | 'improvement' | 'bugfix' | 'deployment';

export interface WebsiteTask {
  id?: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  progress?: number;
  completedDate?: string;
  blocker?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface WebsiteMilestone {
  id?: string;
  name: string;
  progress: number;
  status: MilestoneStatus;
  dueDate: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface WebsiteChange {
  id?: string;
  type: ChangeType;
  title: string;
  date: string;
  description: string;
  createdAt?: Date;
}

export interface WebsitePerformance {
  uptime: number;
  avgLoadTime: number;
  lighthouseScores: {
    performance: number;
    accessibility: number;
    seo: number;
    bestPractices: number;
  };
  updatedAt?: Date;
}

export interface WebsiteDashboardData {
  clientId: string;
  dashboardId: string;
  summary: {
    tasksCompleted: number;
    tasksInProgress: number;
    tasksPending: number;
    projectProgress: number;
    tasksThisWeek: number;
    openIssues: number;
  };
  updatedAt?: Date;
}

// Firestore collection paths
export const COLLECTIONS = {
  USERS: 'users',
  CLIENTS: 'clients',
  DASHBOARDS: 'dashboards',
  WEEKLY_REPORTS: 'weeklyReports',
  LINKEDIN_WEEKLY_REPORTS: 'linkedinWeeklyReports', // Separate collection for LinkedIn
  MESSAGES: 'messages', // Legacy messages
  TICKETS: 'tickets',
  TICKET_MESSAGES: 'ticketMessages',
  WEBSITE_DASHBOARD_DATA: 'websiteDashboardData',
  WEBSITE_TASKS: 'websiteTasks',
  WEBSITE_MILESTONES: 'websiteMilestones',
  WEBSITE_CHANGES: 'websiteChanges',
  WEBSITE_PERFORMANCE: 'websitePerformance',
} as const;

