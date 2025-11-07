/**
 * Website Dashboard Functions - Subcollection Version
 * These functions store data as subcollections under the dashboard path
 * Path: clients/{clientId}/dashboards/{dashboardId}/[websiteTasks|websiteMilestones|etc]
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  query,
  orderBy,
  limit,
  Timestamp,
} from 'firebase/firestore';
import { getDb } from './firestore';
import { COLLECTIONS } from '@/lib/types/firestore';
import type {
  WebsiteTask,
  WebsiteMilestone,
  WebsiteChange,
  WebsitePerformance,
  WebsiteDashboardData
} from '@/lib/types/firestore';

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
