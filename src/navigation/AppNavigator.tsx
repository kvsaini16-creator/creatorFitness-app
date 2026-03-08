import React from 'react';
import { View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import GoalSetup from '../screens/GoalSetup';

const styles = StyleSheet.create({
  container: { flex: 1 },
});

export default function AppNavigator() {
  const { initializing, user, profile } = useAuth();

  return (
    <NavigationContainer>
      <View style={styles.container}>
        {initializing ? (
          <LoadingSpinner />
        ) : user && profile?.onboardingCompleted ? (
          <MainNavigator />
        ) : user ? (
          <GoalSetup />
        ) : (
          <AuthNavigator />
        )}
      </View>
    </NavigationContainer>
  );
}
