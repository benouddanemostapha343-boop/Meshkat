import React, { useEffect } from "react";
import { I18nManager } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { ProgressProvider as ProgressContextProvider, useProgress } from "./src/context/ProgressContext";
import {
  AccountScreen,
  AchievementsScreen,
  AdminScreen,
  CategoriesScreen,
  DailyChallengeScreen,
  GameLibraryScreen,
  GameResultScreen,
  GameScreen,
  ImpactScreen,
  LoadingScreen,
  MainTabs,
  NotificationsScreen,
  RootStackParamList,
  SettingsScreen,
  WelcomeScreen,
} from "./src/screens/Screens";
import { colors } from "./src/theme";

const Stack = createNativeStackNavigator<RootStackParamList>();

function NavigationRoot() {
  const { progress, ready } = useProgress();
  useEffect(() => {
    I18nManager.allowRTL(true);
  }, []);

  if (!ready) return <LoadingScreen />;

  return (
    <>
    <StatusBar style={progress.onboardingComplete ? "light" : "dark"} backgroundColor={progress.onboardingComplete ? colors.emerald : colors.cream} />
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.cream }, animation: "slide_from_right" }}>
        {!progress.onboardingComplete ? (
          <>
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="Account" component={AccountScreen} options={{ animation: "slide_from_right" }} />
          </>
        ) : null}
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="Categories" component={CategoriesScreen} />
        <Stack.Screen name="GameLibrary" component={GameLibraryScreen} />
        <Stack.Screen name="DailyChallenge" component={DailyChallengeScreen} />
        <Stack.Screen name="Game" component={GameScreen} />
        <Stack.Screen name="GameResult" component={GameResultScreen} />
        <Stack.Screen name="Achievements" component={AchievementsScreen} />
        <Stack.Screen name="Impact" component={ImpactScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Admin" component={AdminScreen} />
      </Stack.Navigator>
    </NavigationContainer>
    </>
  );
}

export default function App() {
  return (
    <ProgressContextProvider>
      <NavigationRoot />
    </ProgressContextProvider>
  );
}
