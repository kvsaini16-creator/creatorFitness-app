/**
 * Workouts repository. Firestore workouts + workout_entries collections.
 * Safe when Firebase is not configured.
 */

import {
  collection,
  doc,
  setDoc,
  updateDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from 'firebase/firestore';
import { firestore } from '../firebase';
import type {
  FirestoreWorkout,
  FirestoreWorkoutEntry,
} from '../../types';
import { success, failure } from '../../types';
import { nowISO } from '../../utils/dateUtils';

const WORKOUTS_COLLECTION = 'workouts';
const WORKOUT_ENTRIES_COLLECTION = 'workout_entries';

function notConfigured() {
  return failure('Firebase is not configured.');
}

type Result<T> = { success: true; data: T } | { success: false; error: string };

export const workoutsRepository = {
  getRecentWorkouts: async (
    uid: string,
    limitCount: number = 50
  ): Promise<Result<FirestoreWorkout[]>> => {
    if (!firestore) return notConfigured();
    try {
      const q = query(
        collection(firestore, WORKOUTS_COLLECTION),
        where('uid', '==', uid),
        orderBy('performedAt', 'desc'),
        limit(limitCount)
      );
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => d.data() as FirestoreWorkout);
      return success(list);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load workouts';
      return failure(message);
    }
  },

  createWorkout: async (
    uid: string,
    data: {
      name: string;
      performedAt?: string;
      durationMinutes?: number;
      notes?: string;
    }
  ): Promise<Result<FirestoreWorkout>> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(collection(firestore, WORKOUTS_COLLECTION));
      const now = nowISO();
      const performedAt = data.performedAt ?? now;
      const workout: FirestoreWorkout = {
        id: ref.id,
        uid,
        name: data.name,
        performedAt,
        durationMinutes: data.durationMinutes,
        notes: data.notes,
        totalVolume: undefined,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(ref, workout);
      return success(workout);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to create workout';
      return failure(message);
    }
  },

  addWorkoutEntry: async (
    uid: string,
    workoutId: string,
    data: {
      exerciseName: string;
      setNumber: number;
      reps: number;
      weight: number;
      restSeconds?: number;
    }
  ): Promise<Result<FirestoreWorkoutEntry>> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(collection(firestore, WORKOUT_ENTRIES_COLLECTION));
      const now = nowISO();
      const entry: FirestoreWorkoutEntry = {
        id: ref.id,
        uid,
        workoutId,
        exerciseName: data.exerciseName,
        setNumber: data.setNumber,
        reps: data.reps,
        weight: data.weight,
        restSeconds: data.restSeconds,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(ref, entry);
      return success(entry);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to add workout entry';
      return failure(message);
    }
  },

  getWorkoutEntries: async (
    workoutId: string
  ): Promise<Result<FirestoreWorkoutEntry[]>> => {
    if (!firestore) return notConfigured();
    try {
      const q = query(
        collection(firestore, WORKOUT_ENTRIES_COLLECTION),
        where('workoutId', '==', workoutId)
      );
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => d.data() as FirestoreWorkoutEntry);
      list.sort((a, b) => a.setNumber - b.setNumber || a.exerciseName.localeCompare(b.exerciseName));
      return success(list);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load workout entries';
      return failure(message);
    }
  },

  updateWorkout: async (
    workoutId: string,
    updates: Partial<Pick<FirestoreWorkout, 'totalVolume' | 'durationMinutes' | 'notes' | 'updatedAt'>>
  ): Promise<Result<void>> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(firestore, WORKOUTS_COLLECTION, workoutId);
      await updateDoc(ref, { ...updates, updatedAt: nowISO() });
      return success(undefined);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to update workout';
      return failure(message);
    }
  },

  /**
   * Create a workout and its entries in sequence. On entry failure, workout remains (MVP partial save).
   * Computes totalVolume = sum(weight * reps) and updates the workout.
   */
  createWorkoutWithEntries: async (
    uid: string,
    data: {
      name: string;
      performedAt?: string;
      durationMinutes?: number;
      notes?: string;
      entries: Array<{
        exerciseName: string;
        setNumber: number;
        reps: number;
        weight: number;
        restSeconds?: number;
      }>;
    }
  ): Promise<Result<FirestoreWorkout>> => {
    if (!firestore) return notConfigured();
    const createRes = await workoutsRepository.createWorkout(uid, {
      name: data.name,
      performedAt: data.performedAt,
      durationMinutes: data.durationMinutes,
      notes: data.notes,
    });
    if (!createRes.success) return createRes;
    const workout = createRes.data;
    let totalVolume = 0;
    for (const entry of data.entries) {
      const addRes = await workoutsRepository.addWorkoutEntry(uid, workout.id, entry);
      if (!addRes.success) {
        return failure(`Workout created but failed to add exercise: ${addRes.error}`);
      }
      totalVolume += entry.weight * entry.reps;
    }
    const updateRes = await workoutsRepository.updateWorkout(workout.id, { totalVolume });
    if (!updateRes.success) return updateRes;
    return success({ ...workout, totalVolume, updatedAt: nowISO() });
  },
};
