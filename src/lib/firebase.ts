import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';

// Gracefully load config: use the JSON file if available (in AI Studio), otherwise fallback to Vercel env vars
const configModules = import.meta.glob('../../firebase-applet-config.json', { eager: true });
let firebaseConfig: any = {};

if (Object.keys(configModules).length > 0) {
  firebaseConfig = (configModules['../../firebase-applet-config.json'] as any).default || configModules['../../firebase-applet-config.json'];
} else {
  firebaseConfig = {
    apiKey: (import.meta as any).env?.VITE_FIREBASE_API_KEY || (process.env as any).FIREBASE_API_KEY,
    authDomain: (import.meta as any).env?.VITE_FIREBASE_AUTH_DOMAIN || (process.env as any).FIREBASE_AUTH_DOMAIN,
    projectId: (import.meta as any).env?.VITE_FIREBASE_PROJECT_ID || (process.env as any).FIREBASE_PROJECT_ID,
    storageBucket: (import.meta as any).env?.VITE_FIREBASE_STORAGE_BUCKET || (process.env as any).FIREBASE_STORAGE_BUCKET,
    messagingSenderId: (import.meta as any).env?.VITE_FIREBASE_MESSAGING_SENDER_ID || (process.env as any).FIREBASE_MESSAGING_SENDER_ID,
    appId: (import.meta as any).env?.VITE_FIREBASE_APP_ID || (process.env as any).FIREBASE_APP_ID,
    firestoreDatabaseId: (import.meta as any).env?.VITE_FIREBASE_DATABASE_ID || (process.env as any).FIREBASE_DATABASE_ID || "(default)",
  };
}

const isConfigValid = firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey !== "MISSING_API_KEY";

export const app = isConfigValid ? initializeApp(firebaseConfig) : null;
export const db = app ? getFirestore(app, firebaseConfig.firestoreDatabaseId || "(default)") : null as any;
export const auth = app ? getAuth() : null as any;

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: any[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) {
    console.warn("Firebase config is invalid or missing. Running in mock/disconnected mode.");
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    // We don't always want to throw on test, just log
    console.warn("Connection test failed (expected if test doc doesn't exist):", error);
  }
}
testConnection();
