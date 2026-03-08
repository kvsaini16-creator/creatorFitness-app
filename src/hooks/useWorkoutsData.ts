/**
 * Recent workouts with entries for the Workouts screen.
 * Keeps repository logic out of the screen.
 */

import { useState, useCallback, useEffect } from 'react';
import { workoutsRepository } from '../services/repositories/workoutsRepository';
import type { FirestoreWorkout, FirestoreWorkoutEntry } from '../types';

export interface WorkoutWithEntries {
  workout: FirestoreWorkout;
  entries: FirestoreWorkoutEntry[];
}

const DEFAULT_LIMIT = 50;

export function useWorkoutsData(uid: string | null): {
  workouts: WorkoutWithEntries[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const [workouts, setWorkouts] = useState<WorkoutWithEntries[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!uid) {
      setWorkouts([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await workoutsRepository.getRecentWorkouts(uid, DEFAULT_LIMIT);
      if (!res.success) {
        setError(res.error);
        setWorkouts([]);
        setIsLoading(false);
        return;
      }

      const list = res.data;
      const withEntries: WorkoutWithEntries[] = await Promise.all(
        list.map(async (w) => {
          const entriesRes = await workoutsRepository.getWorkoutEntries(w.id);
          const entries = entriesRes.success ? entriesRes.data : [];
          return { workout: w, entries };
        })
      );

      setWorkouts(withEntries);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load workouts');
      setWorkouts([]);
    } finally {
      setIsLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { workouts, isLoading, error, refetch: fetch };
}
