import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import HomeDashboard from '../screens/HomeDashboard';
import Meals from '../screens/Meals';
import Workouts from '../screens/Workouts';
import Progress from '../screens/Progress';
import Profile from '../screens/Profile';
import SettingsScreen from '../screens/Settings';
import AICoach from '../screens/AICoach';
import AddFood from '../screens/AddFood';
import WorkoutLogger from '../screens/WorkoutLogger';
import GoalSetup from '../screens/GoalSetup';
import { colors } from '../theme/theme';
import type { RootStackParamList, MainTabParamList } from '../types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createStackNavigator<RootStackParamList>();

const tabIcons: Record<keyof MainTabParamList, React.ComponentProps<typeof Ionicons>['name']> = {
  Home: 'home',
  Meals: 'fast-food',
  Workouts: 'barbell',
  Progress: 'stats-chart',
  Profile: 'person',
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.card, borderTopWidth: 0 },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarIcon: ({ color, size }) => {
          const iconName = tabIcons[route.name] ?? 'home';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeDashboard} />
      <Tab.Screen name="Meals" component={Meals} />
      <Tab.Screen name="Workouts" component={Workouts} />
      <Tab.Screen name="Progress" component={Progress} />
      <Tab.Screen name="Profile" component={Profile} />
    </Tab.Navigator>
  );
}

export default function MainNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="AICoach" component={AICoach} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="GoalSetup" component={GoalSetup} />
      <Stack.Screen name="AddFood" component={AddFood} />
      <Stack.Screen name="WorkoutLogger" component={WorkoutLogger} />
    </Stack.Navigator>
  );
}
