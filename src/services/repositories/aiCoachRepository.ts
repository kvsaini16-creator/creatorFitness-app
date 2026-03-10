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
import { aiCoachApi, buildMessagesForApi, type ChatMessage } from '../api/aiCoach';
import { buildAIUserContext } from '../ai/aiContextBuilder';
import type { FirestoreAIMessage, AIMessageRole } from '../../types';
import { success, failure } from '../../types';
import { nowISO } from '../../utils/dateUtils';

const COLLECTION = 'ai_messages';

function notConfigured() {
  return failure('Firebase is not configured.');
}

type Result<T> = { success: true; data: T } | { success: false; error: string };

function toChatMessage(m: FirestoreAIMessage): ChatMessage {
  return { role: m.role as 'user' | 'assistant', content: m.content };
}

export const aiCoachRepository = {
  /**
   * Send user message: persist to Firestore, call AI, persist assistant reply.
   * User message is saved before the API call so it is not lost on failure.
   */
  sendUserMessage: async (
    uid: string,
    userContent: string,
    conversationId?: string
  ): Promise<Result<{ reply: string }>> => {
    const convId = conversationId ?? uid;

    const getRes = await aiCoachRepository.getMessages(uid, convId);
    const previous = getRes.success ? getRes.data : [];

    const saveUserRes = await aiCoachRepository.saveMessage(uid, {
      role: 'user',
      content: userContent,
      conversationId: convId,
    });
    if (!saveUserRes.success) return saveUserRes;

    const history: ChatMessage[] = previous
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map(toChatMessage);

    // Build concise, best-effort user context for this request.
    const userContext = await buildAIUserContext(uid);

    const messagesForApi = buildMessagesForApi(history, userContent, userContext);

    const apiRes = await aiCoachApi.sendMessages(messagesForApi);
    if (!apiRes.success) return apiRes;

    const saveAssistantRes = await aiCoachRepository.saveMessage(uid, {
      role: 'assistant',
      content: apiRes.data.reply,
      conversationId: convId,
    });
    if (!saveAssistantRes.success) return saveAssistantRes;

    return success({ reply: apiRes.data.reply });
  },

  sendMessage: async (
    message: string
  ): Promise<
    { success: true; data: { reply: string } } | { success: false; error: string }
  > => {
    const result = await aiCoachApi.sendMessages(
      buildMessagesForApi([], message)
    );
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
