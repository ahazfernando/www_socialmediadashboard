import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  Timestamp,
  arrayUnion,
} from 'firebase/firestore';
import { db as dbConfig } from './config';

// Helper to get db instance
export const getDb = () => {
  if (!dbConfig) {
    throw new Error('Firebase is not configured. Please set up your .env.local file.');
  }
  return dbConfig;
};
import { COLLECTIONS } from '@/lib/types/firestore';
import type {
  Client,
  Dashboard,
  WeeklyReport,
  LinkedInWeeklyReport,
  Message,
  Ticket,
  TicketMessage,
  WebsiteTask,
  WebsiteMilestone,
  WebsiteChange,
  WebsitePerformance,
  WebsiteDashboardData
} from '@/lib/types/firestore';

// Clients
export const getAllClients = async (): Promise<(Client & { id: string })[]> => {
  try {
    const db = getDb();
    const clientsSnapshot = await getDocs(collection(db, COLLECTIONS.CLIENTS));
    return clientsSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as (Client & { id: string })[];
  } catch (error) {
    console.error('Error fetching clients:', error);
    return [];
  }
};

export const getClient = async (clientId: string): Promise<(Client & { id: string }) | null> => {
  try {
    const db = getDb();
    const clientDoc = await getDoc(doc(db, COLLECTIONS.CLIENTS, clientId));
    if (clientDoc.exists()) {
      return {
        id: clientDoc.id,
        ...clientDoc.data(),
      } as Client & { id: string };
    }
    return null;
  } catch (error) {
    console.error('Error fetching client:', error);
    return null;
  }
};

// Dashboards
export const getDashboards = async (clientId: string): Promise<(Dashboard & { id: string })[]> => {
  try {
    const db = getDb();
    const dashboardsRef = collection(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS
    );
    const dashboardsSnapshot = await getDocs(dashboardsRef);
    return dashboardsSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as (Dashboard & { id: string })[];
  } catch (error) {
    console.error('Error fetching dashboards:', error);
    return [];
  }
};

// Weekly Reports
export const getWeeklyReports = async (
  clientId: string,
  dashboardId: string
): Promise<(WeeklyReport & { id: string })[]> => {
  try {
    const db = getDb();
    const reportsRef = collection(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEEKLY_REPORTS
    );
    const q = query(reportsRef, orderBy('startDate', 'desc'));
    const reportsSnapshot = await getDocs(q);
    return reportsSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as (WeeklyReport & { id: string })[];
  } catch (error) {
    console.error('Error fetching weekly reports:', error);
    return [];
  }
};

export const getLatestWeeklyReport = async (
  clientId: string,
  dashboardId: string
): Promise<(WeeklyReport & { id: string }) | null> => {
  try {
    const db = getDb();
    const reportsRef = collection(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEEKLY_REPORTS
    );
    const q = query(reportsRef, orderBy('startDate', 'desc'), limit(1));
    const reportsSnapshot = await getDocs(q);
    if (!reportsSnapshot.empty) {
      const doc = reportsSnapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data(),
      } as (WeeklyReport & { id: string });
    }
    return null;
  } catch (error) {
    console.error('Error fetching latest weekly report:', error);
    return null;
  }
};

// LinkedIn Weekly Reports
export const getLinkedInWeeklyReports = async (
  clientId: string,
  dashboardId: string
): Promise<(LinkedInWeeklyReport & { id: string })[]> => {
  try {
    const db = getDb();
    const reportsRef = collection(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.LINKEDIN_WEEKLY_REPORTS
    );
    const q = query(reportsRef, orderBy('startDate', 'desc'));
    const reportsSnapshot = await getDocs(q);
    return reportsSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as (LinkedInWeeklyReport & { id: string })[];
  } catch (error) {
    console.error('Error fetching LinkedIn weekly reports:', error);
    return [];
  }
};

export const getLatestLinkedInWeeklyReport = async (
  clientId: string,
  dashboardId: string
): Promise<(LinkedInWeeklyReport & { id: string }) | null> => {
  try {
    const db = getDb();
    const reportsRef = collection(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.LINKEDIN_WEEKLY_REPORTS
    );
    const q = query(reportsRef, orderBy('startDate', 'desc'), limit(1));
    const reportsSnapshot = await getDocs(q);
    if (!reportsSnapshot.empty) {
      const doc = reportsSnapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data(),
      } as (LinkedInWeeklyReport & { id: string });
    }
    return null;
  } catch (error) {
    console.error('Error fetching latest LinkedIn weekly report:', error);
    return null;
  }
};

// Messages
export const sendMessage = async (message: Omit<Message, 'id' | 'createdAt' | 'readBy'>): Promise<string> => {
  try {
    const db = getDb();
    const messageData = {
      ...message,
      createdAt: Timestamp.now(),
      readBy: [message.senderId], // Sender has already read it
    };
    const docRef = await addDoc(collection(db, COLLECTIONS.MESSAGES), messageData);
    return docRef.id;
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
};

export const markMessageAsRead = async (messageId: string, userId: string): Promise<void> => {
  try {
    const db = getDb();
    await updateDoc(doc(db, COLLECTIONS.MESSAGES, messageId), {
      readBy: arrayUnion(userId),
    });
  } catch (error) {
    console.error('Error marking message as read:', error);
  }
};

export const subscribeToMessages = (
  clientId: string,
  callback: (messages: (Message & { id: string })[]) => void
): (() => void) => {
  try {
    const db = getDb();
    const q = query(
      collection(db, COLLECTIONS.MESSAGES),
      where('clientId', '==', clientId),
      orderBy('createdAt', 'asc')
    );

    return onSnapshot(q, (snapshot) => {
      const messages = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
      })) as (Message & { id: string })[];
      callback(messages);
    });
  } catch (error) {
    console.error('Error subscribing to messages:', error);
    return () => {};
  }
};

// Tickets
export const createTicket = async (
  ticket: Omit<Ticket, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> => {
  try {
    const db = getDb();
    const ticketData = {
      ...ticket,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
    const docRef = await addDoc(collection(db, COLLECTIONS.TICKETS), ticketData);
    return docRef.id;
  } catch (error) {
    console.error('Error creating ticket:', error);
    throw error;
  }
};

export const updateTicket = async (
  ticketId: string,
  updates: Partial<Omit<Ticket, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> => {
  try {
    const db = getDb();
    const updateData: any = {
      ...updates,
      updatedAt: Timestamp.now(),
    };

    // Add timestamps for status changes
    if (updates.status === 'resolved') {
      updateData.resolvedAt = Timestamp.now();
    } else if (updates.status === 'closed') {
      updateData.closedAt = Timestamp.now();
    }

    await updateDoc(doc(db, COLLECTIONS.TICKETS, ticketId), updateData);
  } catch (error) {
    console.error('Error updating ticket:', error);
    throw error;
  }
};

export const getTicket = async (ticketId: string): Promise<(Ticket & { id: string }) | null> => {
  try {
    const db = getDb();
    const ticketDoc = await getDoc(doc(db, COLLECTIONS.TICKETS, ticketId));
    if (ticketDoc.exists()) {
      return {
        id: ticketDoc.id,
        ...ticketDoc.data(),
        createdAt: ticketDoc.data().createdAt?.toDate() || new Date(),
        updatedAt: ticketDoc.data().updatedAt?.toDate() || new Date(),
        resolvedAt: ticketDoc.data().resolvedAt?.toDate(),
        closedAt: ticketDoc.data().closedAt?.toDate(),
      } as (Ticket & { id: string });
    }
    return null;
  } catch (error) {
    console.error('Error fetching ticket:', error);
    return null;
  }
};

export const subscribeToTickets = (
  clientId: string | null, // null for admin to see all tickets
  callback: (tickets: (Ticket & { id: string })[]) => void
): (() => void) => {
  try {
    const db = getDb();
    let q;

    if (clientId) {
      // Client view: only their tickets
      q = query(
        collection(db, COLLECTIONS.TICKETS),
        where('clientId', '==', clientId),
        orderBy('updatedAt', 'desc')
      );
    } else {
      // Admin view: all tickets
      q = query(
        collection(db, COLLECTIONS.TICKETS),
        orderBy('updatedAt', 'desc')
      );
    }

    return onSnapshot(q, (snapshot) => {
      const tickets = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        resolvedAt: doc.data().resolvedAt?.toDate(),
        closedAt: doc.data().closedAt?.toDate(),
      })) as (Ticket & { id: string })[];
      callback(tickets);
    });
  } catch (error) {
    console.error('Error subscribing to tickets:', error);
    return () => {};
  }
};

// Ticket Messages
export const sendTicketMessage = async (
  message: Omit<TicketMessage, 'id' | 'createdAt'>
): Promise<string> => {
  try {
    const db = getDb();
    const messageData = {
      ...message,
      createdAt: Timestamp.now(),
    };

    // Add message to subcollection
    const docRef = await addDoc(collection(db, COLLECTIONS.TICKET_MESSAGES), messageData);

    // Update ticket's updatedAt timestamp
    await updateDoc(doc(db, COLLECTIONS.TICKETS, message.ticketId), {
      updatedAt: Timestamp.now(),
    });

    return docRef.id;
  } catch (error) {
    console.error('Error sending ticket message:', error);
    throw error;
  }
};

export const subscribeToTicketMessages = (
  ticketId: string,
  callback: (messages: (TicketMessage & { id: string })[]) => void
): (() => void) => {
  try {
    const db = getDb();
    const q = query(
      collection(db, COLLECTIONS.TICKET_MESSAGES),
      where('ticketId', '==', ticketId),
      orderBy('createdAt', 'asc')
    );

    return onSnapshot(q, (snapshot) => {
      const messages = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
      })) as (TicketMessage & { id: string })[];
      callback(messages);
    });
  } catch (error) {
    console.error('Error subscribing to ticket messages:', error);
    return () => {};
  }
};

// Website Dashboard Management

// Dashboard Data
export const getWebsiteDashboardData = async (
  clientId: string,
  dashboardId: string
): Promise<WebsiteDashboardData | null> => {
  try {
    const db = getDb();
    const docRef = doc(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_DASHBOARD_DATA,
      'summary'
    );
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return {
        ...docSnap.data(),
        updatedAt: docSnap.data().updatedAt?.toDate(),
      } as WebsiteDashboardData;
    }
    return null;
  } catch (error) {
    console.error('Error fetching website dashboard data:', error);
    return null;
  }
};

export const updateWebsiteDashboardData = async (
  clientId: string,
  dashboardId: string,
  data: Partial<WebsiteDashboardData>
): Promise<void> => {
  try {
    const db = getDb();
    const docRef = doc(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_DASHBOARD_DATA,
      'summary'
    );
    await setDoc(docRef, {
      ...data,
      clientId,
      dashboardId,
      updatedAt: Timestamp.now(),
    }, { merge: true });
  } catch (error) {
    console.error('Error updating website dashboard data:', error);
    throw error;
  }
};

// Tasks
export const getWebsiteTasks = async (
  clientId: string,
  dashboardId: string
): Promise<(WebsiteTask & { id: string })[]> => {
  try {
    const db = getDb();
    const tasksRef = collection(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_TASKS
    );
    const q = query(tasksRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate(),
      updatedAt: doc.data().updatedAt?.toDate(),
    })) as (WebsiteTask & { id: string })[];
  } catch (error) {
    console.error('Error fetching website tasks:', error);
    return [];
  }
};

export const createWebsiteTask = async (
  clientId: string,
  dashboardId: string,
  task: Omit<WebsiteTask, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> => {
  try {
    const db = getDb();
    const tasksRef = collection(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_TASKS
    );
    const taskData = {
      ...task,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
    const docRef = await addDoc(tasksRef, taskData);
    return docRef.id;
  } catch (error) {
    console.error('Error creating website task:', error);
    throw error;
  }
};

export const updateWebsiteTask = async (
  clientId: string,
  dashboardId: string,
  taskId: string,
  updates: Partial<WebsiteTask>
): Promise<void> => {
  try {
    const db = getDb();
    const taskRef = doc(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_TASKS,
      taskId
    );
    await updateDoc(taskRef, {
      ...updates,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error updating website task:', error);
    throw error;
  }
};

export const deleteWebsiteTask = async (
  clientId: string,
  dashboardId: string,
  taskId: string
): Promise<void> => {
  try {
    const db = getDb();
    const taskRef = doc(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_TASKS,
      taskId
    );
    await updateDoc(taskRef, {
      deletedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error deleting website task:', error);
    throw error;
  }
};

// Milestones
export const getWebsiteMilestones = async (
  clientId: string,
  dashboardId: string
): Promise<(WebsiteMilestone & { id: string })[]> => {
  try {
    const db = getDb();
    const milestonesRef = collection(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_MILESTONES
    );
    const q = query(milestonesRef, orderBy('dueDate', 'asc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate(),
      updatedAt: doc.data().updatedAt?.toDate(),
    })) as (WebsiteMilestone & { id: string })[];
  } catch (error) {
    console.error('Error fetching website milestones:', error);
    return [];
  }
};

export const createWebsiteMilestone = async (
  clientId: string,
  dashboardId: string,
  milestone: Omit<WebsiteMilestone, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> => {
  try {
    const db = getDb();
    const milestonesRef = collection(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_MILESTONES
    );
    const milestoneData = {
      ...milestone,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
    const docRef = await addDoc(milestonesRef, milestoneData);
    return docRef.id;
  } catch (error) {
    console.error('Error creating website milestone:', error);
    throw error;
  }
};

export const updateWebsiteMilestone = async (
  clientId: string,
  dashboardId: string,
  milestoneId: string,
  updates: Partial<WebsiteMilestone>
): Promise<void> => {
  try {
    const db = getDb();
    const milestoneRef = doc(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_MILESTONES,
      milestoneId
    );
    await updateDoc(milestoneRef, {
      ...updates,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error updating website milestone:', error);
    throw error;
  }
};

export const deleteWebsiteMilestone = async (
  clientId: string,
  dashboardId: string,
  milestoneId: string
): Promise<void> => {
  try {
    const db = getDb();
    const milestoneRef = doc(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_MILESTONES,
      milestoneId
    );
    await updateDoc(milestoneRef, {
      deletedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error deleting website milestone:', error);
    throw error;
  }
};

// Changes/Updates
export const getWebsiteChanges = async (
  clientId: string,
  dashboardId: string
): Promise<(WebsiteChange & { id: string })[]> => {
  try {
    const db = getDb();
    const changesRef = collection(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_CHANGES
    );
    const q = query(changesRef, orderBy('date', 'desc'), limit(20));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate(),
    })) as (WebsiteChange & { id: string })[];
  } catch (error) {
    console.error('Error fetching website changes:', error);
    return [];
  }
};

export const createWebsiteChange = async (
  clientId: string,
  dashboardId: string,
  change: Omit<WebsiteChange, 'id' | 'createdAt'>
): Promise<string> => {
  try {
    const db = getDb();
    const changesRef = collection(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_CHANGES
    );
    const changeData = {
      ...change,
      createdAt: Timestamp.now(),
    };
    const docRef = await addDoc(changesRef, changeData);
    return docRef.id;
  } catch (error) {
    console.error('Error creating website change:', error);
    throw error;
  }
};

export const deleteWebsiteChange = async (
  clientId: string,
  dashboardId: string,
  changeId: string
): Promise<void> => {
  try {
    const db = getDb();
    const changeRef = doc(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_CHANGES,
      changeId
    );
    await updateDoc(changeRef, {
      deletedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error deleting website change:', error);
    throw error;
  }
};

// Performance Data
export const getWebsitePerformance = async (
  clientId: string,
  dashboardId: string
): Promise<WebsitePerformance | null> => {
  try {
    const db = getDb();
    const docRef = doc(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_PERFORMANCE,
      'performance'
    );
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return {
        ...docSnap.data(),
        updatedAt: docSnap.data().updatedAt?.toDate(),
      } as WebsitePerformance;
    }
    return null;
  } catch (error) {
    console.error('Error fetching website performance:', error);
    return null;
  }
};

export const updateWebsitePerformance = async (
  clientId: string,
  dashboardId: string,
  performance: Omit<WebsitePerformance, 'updatedAt'>
): Promise<void> => {
  try {
    const db = getDb();
    const docRef = doc(
      db,
      COLLECTIONS.CLIENTS,
      clientId,
      COLLECTIONS.DASHBOARDS,
      dashboardId,
      COLLECTIONS.WEBSITE_PERFORMANCE,
      'performance'
    );
    await setDoc(docRef, {
      ...performance,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error updating website performance:', error);
    throw error;
  }
};

