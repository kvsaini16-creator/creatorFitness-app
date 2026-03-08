/**
 * Auth repository. Isolates auth from UI; delegates to Firebase.
 * Creates Firestore profile on signup.
 */

import { firebaseService } from '../firebase';
import { userRepository } from './userRepository';
import type { FirestoreProfile } from '../../types';
import { success } from '../../types';

export type AuthUser = { id: string; email: string };

export const authRepository = {
  login: async (email: string, password: string) => {
    const result = await firebaseService.login(email, password);
    if (!result.success) return result;
    return success({ user: result.data.user });
  },

  signup: async (email: string, password: string, displayName?: string) => {
    const result = await firebaseService.signup(email, password);
    if (!result.success) return result;
    const createResult = await userRepository.createProfile(result.data.user.id, {
      email: result.data.user.email,
      displayName,
    });
    if (!createResult.success) return createResult;
    return success({ user: result.data.user });
  },

  logout: async () => firebaseService.logout(),

  getCurrentUser: () => firebaseService.getCurrentUser(),

  subscribeToAuthState: (callback: (user: AuthUser | null) => void) =>
    firebaseService.subscribeToAuthState(callback),

  getUserProfile: async (
    userId: string
  ): Promise<{ success: true; data: FirestoreProfile | null } | { success: false; error: string }> => {
    const result = await firebaseService.getUserData(userId);
    if (!result.success) return { success: false, error: result.error };
    return success(result.data as FirestoreProfile | null);
  },
};
