import type { UserProfile, Meal, Workout, ProgressEntry } from '../types';

export const dummyUser: UserProfile = {
  id: 'user1',
  name: 'Alex',
  calorieGoal: 2200,
  streak: 5,
};

export const dummyMeals: Meal[] = [
  {
    id: 'meal1',
    type: 'Breakfast',
    foods: [
      { name: 'Oatmeal', calories: 250, protein: 8, carbs: 45, fats: 4 },
      { name: 'Banana', calories: 100, protein: 1, carbs: 27, fats: 0 },
    ],
    totalCalories: 350,
    protein: 9,
    carbs: 72,
    fats: 4,
  },
  {
    id: 'meal2',
    type: 'Lunch',
    foods: [
      { name: 'Grilled Chicken', calories: 300, protein: 35, carbs: 0, fats: 7 },
      { name: 'Rice', calories: 200, protein: 4, carbs: 44, fats: 1 },
    ],
    totalCalories: 500,
    protein: 39,
    carbs: 44,
    fats: 8,
  },
];

export const dummyWorkouts: Workout[] = [
  {
    id: 'workout1',
    name: 'Push Day',
    date: '2026-03-09',
    exercises: [
      { name: 'Bench Press', sets: 4, reps: 10, weight: 60 },
      { name: 'Shoulder Press', sets: 3, reps: 12, weight: 30 },
    ],
  },
];

export const dummyProgress: ProgressEntry = {
  calories: [1800, 2000, 2200, 2100, 2300, 1900, 2000],
  weight: [80, 79.8, 79.5, 79.2, 79, 78.8, 78.5],
  workouts: [1, 1, 0, 1, 1, 0, 1],
  macros: {
    protein: 150,
    carbs: 250,
    fats: 60,
  },
};
