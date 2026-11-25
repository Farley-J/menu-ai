import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { AppHeader } from "../components/AppHeader";
import { colors } from "../lib/theme";

const MESSAGES = [
  "Envoi de la photo…",
  "Lecture du menu…",
  "Vérification des restrictions…",
  "Presque terminé…",
];

export function AnalyzingScreen() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % MESSAGES.length);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <AppHeader />
      </View>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.message}>{MESSAGES[index]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 16,
  },
  header: {
    position: "absolute",
    top: 56,
    left: 0,
    right: 0,
  },
  message: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
  },
});
