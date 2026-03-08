/**
 * Firebase config from environment.
 * Required for real auth: EXPO_PUBLIC_FIREBASE_* (see getFirebaseConfig).
 * If missing, getFirebaseConfig returns null and init is skipped (auth will fail with a clear message).
 */
const ENV = typeof process !== 'undefined' ? process.env : ({} as NodeJS.Process['env']);

export function getFirebaseConfig(): {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
} | null {
  const apiKey = ENV.EXPO_PUBLIC_FIREBASE_API_KEY;
  const authDomain = ENV.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = ENV.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
  const storageBucket = ENV.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET;
  const messagingSenderId = ENV.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  const appId = ENV.EXPO_PUBLIC_FIREBASE_APP_ID;

  if (!apiKey || !authDomain || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket: storageBucket ?? '',
    messagingSenderId: messagingSenderId ?? '',
    appId,
  };
}
