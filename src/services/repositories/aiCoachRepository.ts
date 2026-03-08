/**
 * AI Coach repository. API for chat + Firestore ai_messages persistence.
 * Safe when Firebase is not configured (persistence methods return failure).
 */

import {
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  writeBatch,
} from 'firebase/firestore';
import { firestore } from '../firebase';
import { aiCoachApi } from '../api/aiCoach';
import type { FirestoreAIMessage, AIMessageRole } from '../../types';
import { success, failure } from '../../types';
import { nowISO } from '../../utils/dateUtils';

const COLLECTION = 'ai_messages';

function notConfigured() {
  return failure('Firebase is not configured.');
}

type Result<T> = { success: true; data: T } | { success: false; error: string };

export const aiCoachRepository = {
  sendMessage: async (
    message: string
  ): Promise<
    { success: true; data: { reply: string } } | { success: false; error: string }
  > => {
    const result = await aiCoachApi.sendMessage(message);
    if (!result.success) return failure(result.error);
    return success(result.data);
  },

  getMessages: async (
    uid: string,
    conversationId?: string,
    limitCount: number = 100
  ): Promise<Result<FirestoreAIMessage[]>> => {
    if (!firestore) return notConfigured();
    try {
      let q = query(
        collection(firestore, COLLECTION),
        where('uid', '==', uid)
      );
      if (conversationId) {
        q = query(q, where('conversationId', '==', conversationId));
      }
      q = query(q, orderBy('createdAt', 'desc'), limit(limitCount));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => d.data() as FirestoreAIMessage);
      list.reverse();
      return success(list);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load messages';
      return failure(message);
    }
  },

  saveMessage: async (
    uid: string,
    data: {
      role: AIMessageRole;
      content: string;
      conversationId?: string;
      metadata?: Record<string, unknown>;
    }
  ): Promise<Result<FirestoreAIMessage>> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(collection(firestore, COLLECTION));
      const now = nowISO();
      const msg: FirestoreAIMessage = {
        id: ref.id,
        uid,
        role: data.role,
        content: data.content,
        createdAt: now,
        conversationId: data.conversationId,
        metadata: data.metadata,
      };
      await setDoc(ref, msg);
      return success(msg);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to save message';
      return failure(message);
    }
  },

  clearConversation: async (
    uid: string,
    conversationId?: string
  ): Promise<Result<void>> => {
    if (!firestore) return notConfigured();
    try {
      let q = query(
        collection(firestore, COLLECTION),
        where('uid', '==', uid)
      );
      if (conversationId) {
        q = query(q, where('conversationId', '==', conversationId));
      }
      const snap = await getDocs(q);
      const batch = writeBatch(firestore);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      return success(undefined);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to clear conversation';
      return failure(message);
    }
  },
};
