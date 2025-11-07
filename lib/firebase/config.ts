import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

// Validate environment variables
const requiredEnvVars = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Check if all required environment variables are set and not placeholder values
const isValidConfig = Object.values(requiredEnvVars).every(
  (value) => value && 
  !value.includes('your_') && 
  !value.includes('your-') && 
  value !== '123456789012' &&
  value !== '1:123456789012:web:abcdef123456'
);

if (!isValidConfig && typeof window === 'undefined') {
  // Server-side: throw error with helpful message
  const missingVars = Object.entries(requiredEnvVars)
    .filter(([key, value]) => !value || value.includes('your_') || value.includes('your-'))
    .map(([key]) => key);

  throw new Error(
    `Firebase configuration is missing or invalid. Please set the following environment variables in .env.local:\n` +
    `- ${missingVars.join('\n- ')}\n\n` +
    `See .env.example for the required format.`
  );
}

const firebaseConfig = {
  apiKey: requiredEnvVars.apiKey || '',
  authDomain: requiredEnvVars.authDomain || '',
  projectId: requiredEnvVars.projectId || '',
  storageBucket: requiredEnvVars.storageBucket || '',
  messagingSenderId: requiredEnvVars.messagingSenderId || '',
  appId: requiredEnvVars.appId || '',
};

// Initialize Firebase only if we have valid config
let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isValidConfig) {
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApps()[0];
  }

  // Initialize Firebase services
  auth = getAuth(app);
  db = getFirestore(app);
} else if (typeof window !== 'undefined') {
  // Client-side: log warning instead of crashing
  console.warn(
    'Firebase is not configured. Please set up your .env.local file with Firebase credentials.\n' +
    'See .env.example for the required format.'
  );
}

export { auth, db };
export default app;

