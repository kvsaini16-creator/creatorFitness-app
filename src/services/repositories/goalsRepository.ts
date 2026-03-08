/**
 * Goals repository. Firestore goals collection (one document per user, keyed by uid).
 * Idempotent save (setDoc with merge). Safe when Firebase is not configured.
 */

import { doc, setDoc, getDoc } from 'firebase/firestore';
import { firestore } from '../firebase';
import type { FirestoreGoal } from '../../types';
import { success, failure } from '../../types';
import { nowISO } from '../../utils/dateUtils';

const COLLECTION = 'goals';

function notConfigured() {
  return failure('Firebase is not configured.');
}

export type GoalCreateInput = Omit<FirestoreGoal, 'createdAt' | 'updatedAt'>;

export const goalsRepository = {
  getByUserId: async (
    uid: string
  ): Promise<{ success: true; data: FirestoreGoal | null } | { success: false; error: string }> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(firestore, COLLECTION, uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) return success(null);
      return success(snap.data() as FirestoreGoal);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load goal';
      return failure(message);
    }
  },

  save: async (
    uid: string,
    data: Omit<FirestoreGoal, 'uid' | 'createdAt' | 'updatedAt'>
  ): Promise<{ success: true; data: FirestoreGoal } | { success: false; error: string }> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(firestore, COLLECTION, uid);
      const existing = await getDoc(ref);
      const createdAt = existing.exists() ? (existing.data() as FirestoreGoal).createdAt : nowISO();
      const updatedAt = nowISO();
      const goal: FirestoreGoal = {
        uid,
        ...data,
        createdAt,
        updatedAt,
      };
      await setDoc(ref, goal);
      return success(goal);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save goal';
      return failure(message);
    }
  },
};
