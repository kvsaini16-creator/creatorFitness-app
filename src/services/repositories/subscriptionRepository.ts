/**
 * Subscriptions repository. Firestore subscriptions collection (one doc per uid).
 * Placeholder for future billing integration. Safe when Firebase is not configured.
 */

import { doc, setDoc, getDoc } from 'firebase/firestore';
import { firestore } from '../firebase';
import type { FirestoreSubscription } from '../../types';
import { success, failure } from '../../types';
import { nowISO } from '../../utils/dateUtils';

const COLLECTION = 'subscriptions';

function notConfigured() {
  return failure('Firebase is not configured.');
}

type Result<T> = { success: true; data: T } | { success: false; error: string };

export const subscriptionRepository = {
  getSubscription: async (
    uid: string
  ): Promise<Result<FirestoreSubscription | null>> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(firestore, COLLECTION, uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) return success(null);
      return success(snap.data() as FirestoreSubscription);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load subscription';
      return failure(message);
    }
  },

  upsertSubscriptionPlaceholder: async (
    uid: string,
    data?: Partial<{
      isPremium: boolean;
      entitlement: string;
      status: string;
      provider: string;
      currentPeriodEnd: string;
    }>
  ): Promise<Result<FirestoreSubscription>> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(firestore, COLLECTION, uid);
      const existing = await getDoc(ref);
      const now = nowISO();
      let sub: FirestoreSubscription;
      if (existing.exists()) {
        const current = existing.data() as FirestoreSubscription;
        sub = {
          ...current,
          ...data,
          updatedAt: now,
        };
      } else {
        sub = {
          uid,
          isPremium: data?.isPremium ?? false,
          entitlement: data?.entitlement ?? 'none',
          status: data?.status ?? 'inactive',
          provider: data?.provider ?? 'placeholder',
          currentPeriodEnd: data?.currentPeriodEnd,
          createdAt: now,
          updatedAt: now,
        };
      }
      await setDoc(ref, sub);
      return success(sub);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to upsert subscription';
      return failure(message);
    }
  },
};
