import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AppHeader } from "../components/AppHeader";
import {
  recommendationColor,
  recommendationLabel,
  restrictionLabel,
  statusLabel,
} from "../lib/labels";
import type { Meal, MenuAnalysisResponse } from "../lib/types";
import { colors } from "../lib/theme";

type ResultsScreenProps = {
  analysis: MenuAnalysisResponse;
  onHome: () => void;
};

function MealBlock({ meal }: { meal: Meal }) {
  const [expanded, setExpanded] = useState(false);
  const color = recommendationColor(meal.recommendation);

  return (
    <View style={styles.card}>
      <View style={[styles.accent, { backgroundColor: color }]} />
      <View style={styles.cardBody}>
        <Pressable onPress={() => setExpanded((value) => !value)}>
          <Text style={styles.mealName}>{meal.name}</Text>
          {meal.original_name &&
            meal.original_name.trim().toLowerCase() !==
              meal.name.trim().toLowerCase() && (
              <Text style={styles.originalName}>{meal.original_name}</Text>
            )}
          <Text style={[styles.recommendation, { color }]}>
            {recommendationLabel(meal.recommendation)}
          </Text>
          <Text style={styles.toggle}>
            {expanded ? "Masquer les détails" : "Afficher les détails"}
          </Text>
        </Pressable>

        {expanded && (
          <View style={styles.details}>
            {meal.description ? (
              <Text style={styles.description}>{meal.description}</Text>
            ) : null}
            <Text style={styles.section}>Ingrédients</Text>
            <Text style={styles.description}>
              {meal.ingredients.length > 0
                ? meal.ingredients.join(", ")
                : "Aucun ingrédient listé."}
            </Text>
            <Text style={styles.section}>Vérifications</Text>
            {meal.restriction_checks.map((check) => (
              <View
                key={`${meal.name}-${check.restriction}`}
                style={styles.check}
              >
                <Text style={styles.checkTitle}>
                  {statusLabel(check.status)} —{" "}
                  {restrictionLabel(check.restriction)}
                </Text>
                <Text style={styles.description}>{check.reason}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

export function ResultsScreen({ analysis, onHome }: ResultsScreenProps) {
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
    >
      <AppHeader />
      <Pressable onPress={onHome} style={styles.homeBtn}>
        <Text style={styles.homeBtnText}>← Accueil</Text>
      </Pressable>
      {analysis.restaurant_name ? (
        <Text style={styles.restaurant}>{analysis.restaurant_name}</Text>
      ) : null}
      <Text style={styles.meta}>
        {analysis.meals.length} plat{analysis.meals.length === 1 ? "" : "s"}
      </Text>

      {analysis.server_alert ? (
        <View style={styles.alert}>
          <Text style={styles.alertLabel}>
            À montrer au serveur
            {analysis.menu_language
              ? ` · ${analysis.menu_language.toUpperCase()}`
              : ""}
          </Text>
          <Text style={styles.alertBody}>{analysis.server_alert}</Text>
        </View>
      ) : null}

      {analysis.meals.length === 0 ? (
        <Text style={styles.meta}>Aucun plat détecté dans ce menu.</Text>
      ) : (
        analysis.meals.map((meal) => (
          <MealBlock
            key={`${meal.name}-${meal.original_name ?? ""}`}
            meal={meal}
          />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 40,
    gap: 12,
  },
  homeBtn: {
    alignSelf: "flex-start",
  },
  homeBtnText: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: 14,
  },
  restaurant: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  meta: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  alert: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  alertLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: colors.primary,
  },
  alertBody: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  card: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  accent: {
    width: 6,
  },
  cardBody: {
    flex: 1,
    padding: 14,
    gap: 4,
  },
  mealName: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  originalName: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  recommendation: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "600",
  },
  toggle: {
    marginTop: 8,
    fontSize: 13,
    color: colors.primary,
    fontWeight: "600",
  },
  details: {
    marginTop: 12,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  section: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: colors.textSecondary,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  check: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 10,
    gap: 4,
  },
  checkTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textPrimary,
  },
});
