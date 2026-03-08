/**
 * Progress repository. Firestore progress_entries collection.
 * One document per user per dateKey (id = uid_dateKey) for daily rollup.
 * Safe when Firebase is not configured.
 */

import { collection, doc, setDoc, getDoc, getDocs, query, where, orderBy } from 'firebase/firestore';
import { firestore } from '../firebase';
import type { FirestoreProgressEntry } from '../../types';
import { success, failure } from '../../types';
import { nowISO } from '../../utils/dateUtils';

const COLLECTION = 'progress_entries';

function notConfigured() {
  return failure('Firebase is not configured.');
}

type Result<T> = { success: true; data: T } | { success: false; error: string };

function docId(uid: string, dateKey: string): string {
  return `${uid}_${dateKey}`;
}

export const progressRepository = {
  getProgressEntries: async (
    uid: string,
    range?: { fromDateKey: string; toDateKey: string }
  ): Promise<Result<FirestoreProgressEntry[]>> => {
    if (!firestore) return notConfigured();
    try {
      let q = query(
        collection(firestore, COLLECTION),
        where('uid', '==', uid)
      );
      if (range) {
        q = query(
          q,
          where('dateKey', '>=', range.fromDateKey),
          where('dateKey', '<=', range.toDateKey),
          orderBy('dateKey', 'asc')
        );
      } else {
        q = query(q, orderBy('dateKey', 'desc'));
      }
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => d.data() as FirestoreProgressEntry);
      return success(list);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load progress entries';
      return failure(message);
    }
  },

  upsertDailyProgress: async (
    uid: string,
    dateKey: string,
    updates: Partial<{
      weightKg: number;
      caloriesConsumed: number;
      proteinConsumed: number;
      carbsConsumed: number;
      fatsConsumed: number;
      workoutCompleted: boolean;
    }>
  ): Promise<Result<FirestoreProgressEntry>> => {
    if (!firestore) return notConfigured();
    try {
      const id = docId(uid, dateKey);
      const ref = doc(firestore, COLLECTION, id);
      const existing = await getDoc(ref);
      const now = nowISO();
      let entry: FirestoreProgressEntry;
      if (existing.exists()) {
        const current = existing.data() as FirestoreProgressEntry;
        entry = {
          ...current,
          ...updates,
          updatedAt: now,
        };
      } else {
        entry = {
          id,
          uid,
          dateKey,
          ...updates,
          createdAt: now,
          updatedAt: now,
        };
      }
      await setDoc(ref, entry);
      return success(entry);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to upsert progress';
      return failure(message);
    }
  },
};
