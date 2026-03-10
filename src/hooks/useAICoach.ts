/**
 * AI Coach chat: load history, send message with persistence, loading/error state.
 * Keeps repository and API logic out of the screen.
 */

import { useState, useCallback, useEffect } from 'react';
import { aiCoachRepository } from '../services/repositories/aiCoachRepository';
import { isOpenAIConfigured } from '../services/api/openAIConfig';
import type { FirestoreAIMessage } from '../types';

const CONVERSATION_ID_USE_UID = true;

export function useAICoach(uid: string | null): {
  messages: FirestoreAIMessage[];
  isLoading: boolean;
  isSending: boolean;
  error: string | null;
  loadMessages: () => Promise<void>;
  sendMessage: (content: string) => Promise<boolean>;
  clearError: () => void;
  isConfigured: boolean;
} {
  const [messages, setMessages] = useState<FirestoreAIMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const conversationId = CONVERSATION_ID_USE_UID ? uid ?? undefined : undefined;

  const loadMessages = useCallback(async () => {
    if (!uid) {
      setMessages([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    const res = await aiCoachRepository.getMessages(uid, conversationId);
    setIsLoading(false);
    if (res.success) setMessages(res.data);
    else setError(res.error);
  }, [uid, conversationId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const sendMessage = useCallback(
    async (content: string): Promise<boolean> => {
      if (!uid || !content.trim()) return false;
      setIsSending(true);
      setError(null);
      const res = await aiCoachRepository.sendUserMessage(
        uid,
        content.trim(),
        conversationId ?? undefined
      );
      setIsSending(false);
      if (res.success) {
        await loadMessages();
        return true;
      }
      setError(res.error);
      return false;
    },
    [uid, conversationId, loadMessages]
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    messages,
    isLoading,
    isSending,
    error,
    loadMessages,
    sendMessage,
    clearError,
    isConfigured: isOpenAIConfigured(),
  };
}
