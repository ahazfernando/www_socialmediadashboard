import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth as authConfig, db as dbConfig } from './config';
import { User } from '@/lib/types/firestore';
import { COLLECTIONS } from '@/lib/types/firestore';

// Helper to get auth instance
const getAuthInstance = () => {
  if (!authConfig) {
    throw new Error('Firebase is not configured. Please set up your .env.local file.');
  }
  return authConfig;
};

// Helper to get db instance
const getDbInstance = () => {
  if (!dbConfig) {
    throw new Error('Firebase is not configured. Please set up your .env.local file.');
  }
  return dbConfig;
};

export const signIn = async (email: string, password: string) => {
  try {
    const auth = getAuthInstance();
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  } catch (error) {
    throw error;
  }
};

export const signUp = async (email: string, password: string) => {
  const auth = getAuthInstance();
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  return userCredential.user;
};

export const logout = async () => {
  try {
    const auth = getAuthInstance();
    await signOut(auth);
  } catch (error) {
    throw error;
  }
};

export const getCurrentUser = (): FirebaseUser | null => {
  try {
    const auth = getAuthInstance();
    return auth.currentUser;
  } catch (error) {
    return null;
  }
};

export const getUserData = async (userId: string): Promise<User | null> => {
  try {
    const db = getDbInstance();
    const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, userId));
    if (userDoc.exists()) {
      return userDoc.data() as User;
    }
    return null;
  } catch (error) {
    console.error('Error fetching user data:', error);
    return null;
  }
};

export const onAuthChange = (callback: (user: FirebaseUser | null) => void) => {
  try {
    const auth = getAuthInstance();
    return onAuthStateChanged(auth, callback);
  } catch (error) {
    // Return a cleanup function that does nothing if auth is not configured
    return () => {};
  }
};

