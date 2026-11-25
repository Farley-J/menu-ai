import { useState } from "react";
import { SafeAreaView, StatusBar, StyleSheet } from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { analyzeMenu, type MenuImage } from "./src/lib/api";
import type { RestrictionId } from "./src/lib/restrictions";
import type { MenuAnalysisResponse } from "./src/lib/types";
import { colors } from "./src/lib/theme";
import { AnalyzingScreen } from "./src/screens/AnalyzingScreen";
import { ErrorScreen } from "./src/screens/ErrorScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { ResultsScreen } from "./src/screens/ResultsScreen";

type Screen = "home" | "analyzing" | "results" | "error";

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [analysis, setAnalysis] = useState<MenuAnalysisResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState("Une erreur est survenue.");

  async function handleAnalyze(
    image: MenuImage,
    restrictions: RestrictionId[],
  ) {
    setScreen("analyzing");
    setErrorMessage("Une erreur est survenue.");
    try {
      const result = await analyzeMenu(image, restrictions);
      setAnalysis(result);
      setScreen("results");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Échec inattendu de l’analyse.",
      );
      setScreen("error");
    }
  }

  function goHome() {
    setAnalysis(null);
    setScreen("home");
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ExpoStatusBar style="dark" />
      <StatusBar barStyle="dark-content" />
      {screen === "home" && <HomeScreen onAnalyze={handleAnalyze} />}
      {screen === "analyzing" && <AnalyzingScreen />}
      {screen === "results" && analysis && (
        <ResultsScreen analysis={analysis} onHome={goHome} />
      )}
      {screen === "error" && (
        <ErrorScreen message={errorMessage} onRetry={goHome} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
