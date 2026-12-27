import { useState } from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import BrandIntro from "../components/BrandIntro";

export default function RootLayout() {
  const [showIntro, setShowIntro] = useState(true);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />

        <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
          <Navbar />

          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: {
                backgroundColor: "#FFFFFF",
              },
            }}
          />

          {showIntro && (
            <BrandIntro onFinish={() => setShowIntro(false)} />
          )}
        </View>
      </AuthProvider>
    </SafeAreaProvider>
  );
}