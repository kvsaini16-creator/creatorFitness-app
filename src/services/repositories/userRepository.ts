/**
 * User profile repository. Firestore users collection.
 * Create profile on signup, get/update profile. No duplicate writes.
 * Safe when Firebase is not configured (returns failure).
 */

import { doc, setDoc, getDoc } from 'firebase/firestore';
import { firestore } from '../firebase';
import type { FirestoreProfile } from '../../types';
import { success, failure } from '../../types';
import { nowISO } from '../../utils/dateUtils';

const COLLECTION = 'users';

function notConfigured() {
  return failure('Firebase is not configured.');
}

export const userRepository = {
  createProfile: async (
    uid: string,
    data: { email: string; displayName?: string }
  ): Promise<{ success: true; data: FirestoreProfile } | { success: false; error: string }> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(firestore, COLLECTION, uid);
      const existing = await getDoc(ref);
      if (existing.exists()) {
        const current = existing.data() as FirestoreProfile;
        return success(current);
      }
      const profile: FirestoreProfile = {
        uid,
        email: data.email,
        displayName: (data.displayName ?? data.email.split('@')[0]).trim() || 'User',
        createdAt: nowISO(),
        updatedAt: nowISO(),
        onboardingCompleted: false,
        premium: false,
      };
      await setDoc(ref, profile);
      return success(profile);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create profile';
      return failure(message);
    }
  },

  getProfile: async (uid: string): Promise<{ success: true; data: FirestoreProfile | null } | { success: false; error: string }> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(firestore, COLLECTION, uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) return success(null);
      return success(snap.data() as FirestoreProfile);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load profile';
      return failure(message);
    }
  },

  updateProfile: async (
    uid: string,
    updates: Partial<Pick<FirestoreProfile, 'displayName' | 'onboardingCompleted' | 'premium'>>
  ): Promise<{ success: true } | { success: false; error: string }> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(firestore, COLLECTION, uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) return failure('Profile not found');
      const current = snap.data() as FirestoreProfile;
      const updated: FirestoreProfile = {
        ...current,
        ...updates,
        updatedAt: nowISO(),
      };
      await setDoc(ref, updated);
      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update profile';
      return failure(message);
    }
  },
};
