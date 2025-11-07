// Firebase Admin SDK (optional - will use fallback if not available)
let adminApp: any = null;
let adminAuth: any = null;
let adminDb: any = null;

async function loadAdminSDK() {
  try {
    const admin = await import('firebase-admin/app');
    const adminAuthModule = await import('firebase-admin/auth');
    const adminFirestore = await import('firebase-admin/firestore');
    return { admin, adminAuthModule, adminFirestore };
  } catch {
    return null;
  }
}

async function initializeAdmin() {
  if (adminApp) {
    return { app: adminApp, auth: adminAuth, db: adminDb };
  }

  const adminSDK = await loadAdminSDK();
  if (!adminSDK) {
    // firebase-admin not installed, use fallback
    return { app: null, auth: null, db: null };
  }

  const { admin, adminAuthModule, adminFirestore } = adminSDK;
  const { initializeApp, cert, getApps } = admin;
  const { getAuth } = adminAuthModule;
  const { getFirestore } = adminFirestore;

  // Check if already initialized
  const existingApps = getApps();
  if (existingApps.length > 0) {
    adminApp = existingApps[0];
    adminAuth = getAuth(adminApp);
    adminDb = getFirestore(adminApp);
    return { app: adminApp, auth: adminAuth, db: adminDb };
  }

  // Initialize Admin SDK
  try {
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
    const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
    
    let credential = null;
    
    if (serviceAccount) {
      // Service account as JSON string in env var
      try {
        const serviceAccountJson = typeof serviceAccount === 'string' 
          ? JSON.parse(serviceAccount) 
          : serviceAccount;
        credential = cert(serviceAccountJson);
        console.log('📝 Using service account from FIREBASE_SERVICE_ACCOUNT env var');
      } catch (parseError) {
        console.error('❌ Failed to parse FIREBASE_SERVICE_ACCOUNT:', parseError);
      }
    } else if (serviceAccountPath) {
      // Service account as file path
      try {
        const fs = await import('fs');
        const path = await import('path');
        const fullPath = path.resolve(process.cwd(), serviceAccountPath);
        console.log('📂 Looking for service account at:', fullPath);
        
        if (fs.existsSync(fullPath)) {
          const serviceAccountJson = JSON.parse(
            fs.readFileSync(fullPath, 'utf8')
          );
          credential = cert(serviceAccountJson);
          console.log('📝 Using service account from file:', fullPath);
        } else {
          console.warn('⚠️ Service account file not found:', fullPath);
        }
      } catch (fileError) {
        console.error('❌ Failed to load service account file:', fileError);
      }
    }
    
    if (credential) {
      adminApp = initializeApp({
        credential: credential,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      });
      console.log('✅ Firebase Admin SDK initialized with service account');
    } else {
      // Fallback: Initialize with project ID only (requires different auth method)
      // This won't work for Firestore operations but will allow token verification
      console.warn('⚠️ No service account found, Admin SDK will have limited functionality');
      console.log('💡 Tip: Set FIREBASE_SERVICE_ACCOUNT or FIREBASE_SERVICE_ACCOUNT_PATH in .env.local');
      
      // Don't initialize Admin SDK without credentials - it will fail
      // Instead, return null and use fallback methods
      return { app: null, auth: null, db: null };
    }
    
    adminAuth = getAuth(adminApp);
    adminDb = getFirestore(adminApp);
    
    return { app: adminApp, auth: adminAuth, db: adminDb };
  } catch (error: any) {
    console.error('❌ Error initializing Firebase Admin:', error);
    console.log('⚠️ Falling back to client SDK (may have permission issues)');
    return { app: null, auth: null, db: null };
  }
}

// Verify ID token
export async function verifyIdToken(token: string): Promise<{ uid: string; email?: string } | null> {
  try {
    const { auth } = await initializeAdmin();
    
    if (auth) {
      // Use Admin SDK to verify token (most secure)
      const decodedToken = await auth.verifyIdToken(token);
      return {
        uid: decodedToken.uid,
        email: decodedToken.email,
      };
    } else {
      // Fallback: Basic JWT verification (less secure, for development only)
      const parts = token.split('.');
      if (parts.length !== 3) {
        return null;
      }

      try {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
        
        // Check expiration
        if (payload.exp && payload.exp * 1000 < Date.now()) {
          return null;
        }

        return {
          uid: payload.user_id || payload.sub || payload.uid,
          email: payload.email,
        };
      } catch (error) {
        return null;
      }
    }
  } catch (error) {
    console.error('Error verifying token:', error);
    return null;
  }
}

// Get Admin Firestore instance (bypasses security rules)
export async function getAdminDb(): Promise<any> {
  const { db } = await initializeAdmin();
  return db;
}

// Get user data using Admin SDK (bypasses security rules)
export async function getUserDataWithAdmin(userId: string): Promise<{ email: string; displayName: string; role: 'admin' | 'client'; clientId?: string } | null> {
  try {
    const db = await getAdminDb();
    if (!db) {
      console.warn('⚠️ Admin SDK not available (no service account configured)');
      console.log('💡 To fix: Set up FIREBASE_SERVICE_ACCOUNT or FIREBASE_SERVICE_ACCOUNT_PATH in .env.local');
      console.log('🔄 Attempting fallback to client SDK (will likely fail due to security rules)...');
      // Fallback: try using client SDK (might fail if rules block it)
      const { getUserData } = await import('./auth');
      return await getUserData(userId);
    }

    console.log('📖 Fetching user data with Admin SDK for userId:', userId);
    const userDoc = await db.collection('users').doc(userId).get();
    
    if (userDoc.exists) {
      const userData = userDoc.data() as { email: string; displayName: string; role: 'admin' | 'client'; clientId?: string };
      console.log('✅ User data found:', { email: userData.email, role: userData.role });
      return userData;
    } else {
      console.warn('⚠️ User document does not exist for userId:', userId);
      console.log('💡 Create user document in Firestore at /users/' + userId);
      return null;
    }
  } catch (error: any) {
    console.error('❌ Error fetching user data with Admin SDK:', error.message || error);
    // Fallback to client SDK
    try {
      console.log('🔄 Attempting fallback to client SDK...');
      const { getUserData } = await import('./auth');
      return await getUserData(userId);
    } catch (fallbackError: any) {
      console.error('❌ Fallback also failed:', fallbackError.message || fallbackError);
      return null;
    }
  }
}

