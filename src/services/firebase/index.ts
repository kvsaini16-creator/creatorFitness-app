/**
 * Firebase initialization: App, Auth (with persistence), Firestore.
 * If EXPO_PUBLIC_FIREBASE_* env vars are missing, auth runs in stub mode (no crash; auth actions return an error).
 */

import { initializeApp } from 'firebase/app';
import {
  initializeAuth,
  getAuth,
  signInWithEmailAndPassword as firebaseSignIn,
  createUserWithEmailAndPassword as firebaseSignUp,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirebaseConfig } from './config';
import type { ServiceResult } from '../../types';

const CONFIG_NOT_SET = 'Firebase is not configured. Set EXPO_PUBLIC_FIREBASE_* in your environment.';

const config = getFirebaseConfig();
let app: ReturnType<typeof initializeApp>;
let db: ReturnType<typeof getFirestore>;
let authInstance: ReturnType<typeof getAuth>;
let initialized = false;

if (config) {
  app = initializeApp(config);
  db = getFirestore(app);
  try {
    const { getReactNativePersistence } = require('firebase/auth/react-native');
    authInstance = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    authInstance = getAuth(app);
  }
  initialized = true;
} else {
  app = null as unknown as ReturnType<typeof initializeApp>;
  db = null as unknown as ReturnType<typeof getFirestore>;
  authInstance = null as unknown as ReturnType<typeof getAuth>;
}

export const auth = authInstance;
export const firestore = db;

export interface FirebaseAuthUser {
  id: string;
  email: string;
}

function mapUser(u: User | null): FirebaseAuthUser | null {
  if (!u) return null;
  return { id: u.uid, email: u.email ?? '' };
}

export const firebaseService = {
  login: async (email: string, password: string): Promise<ServiceResult<{ user: FirebaseAuthUser }>> => {
    if (!initialized || !auth) return { success: false, error: CONFIG_NOT_SET };
    try {
      const cred = await firebaseSignIn(auth, email.trim(), password);
      return { success: true, data: { user: mapUser(cred.user)! } };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed';
      const code = err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : undefined;
      return { success: false, error: toUserFriendlyAuthError(message, code), code };
    }
  },

  signup: async (email: string, password: string): Promise<ServiceResult<{ user: FirebaseAuthUser }>> => {
    if (!initialized || !auth) return { success: false, error: CONFIG_NOT_SET };
    try {
      const cred = await firebaseSignUp(auth, email.trim(), password);
      return { success: true, data: { user: mapUser(cred.user)! } };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Sign up failed';
      const code = err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : undefined;
      return { success: false, error: toUserFriendlyAuthError(message, code), code };
    }
  },

  logout: async (): Promise<ServiceResult<void>> => {
    if (!initialized || !auth) return { success: false, error: CONFIG_NOT_SET };
    try {
      await firebaseSignOut(auth);
      return { success: true, data: undefined };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Logout failed';
      return { success: false, error: message };
    }
  },

  getCurrentUser: (): FirebaseAuthUser | null => (initialized && auth ? mapUser(auth.currentUser) : null),

  subscribeToAuthState: (callback: (user: FirebaseAuthUser | null) => void) => {
    if (!initialized || !auth) {
      callback(null);
      return () => {};
    }
    return onAuthStateChanged(auth, u => callback(mapUser(u)));
  },

  getUserData: async (userId: string): Promise<ServiceResult<unknown>> => {
    if (!initialized || !db) return { success: false, error: CONFIG_NOT_SET };
    try {
      const ref = doc(firestore, 'users', userId);
      const snap = await getDoc(ref);
      return { success: true, data: snap.exists() ? snap.data() : null };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load profile';
      return { success: false, error: message };
    }
  },
};

function toUserFriendlyAuthError(message: string, code?: string): string {
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password.';
  }
  if (code === 'auth/email-already-in-use') return 'This email is already registered.';
  if (code === 'auth/weak-password') return 'Password is too weak.';
  if (code === 'auth/invalid-email') return 'Invalid email address.';
  if (code === 'auth/network-request-failed') return 'Network error. Check your connection.';
  return message || 'Something went wrong.';
}
