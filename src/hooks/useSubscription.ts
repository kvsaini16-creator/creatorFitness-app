import { useCallback, useEffect, useState } from 'react';
import { subscriptionRepository } from '../services/repositories/subscriptionRepository';
import type { FirestoreSubscription } from '../types';

type Result<T> = { success: true; data: T } | { success: false; error: string };

export function useSubscription(uid: string | null): {
  subscription: FirestoreSubscription | null;
  isPremium: boolean;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const [subscription, setSubscription] = useState<FirestoreSubscription | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!uid) {
      setSubscription(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    const res: Result<FirestoreSubscription | null> =
      await subscriptionRepository.getSubscription(uid);
    if (res.success) {
      setSubscription(res.data);
    } else {
      setSubscription(null);
      setError(res.error);
    }
    setIsLoading(false);
  }, [uid]);

  useEffect(() => {
    void load();
  }, [load]);

  const isPremium = !!(subscription && subscription.isPremium);

  return {
    subscription,
    isPremium,
    isLoading,
    error,
    refetch: load,
  };
}

