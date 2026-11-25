import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { colors } from "../lib/theme";

function BrandIcon() {
  return (
    <View style={styles.iconWrap} accessibilityElementsHidden>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path
          d="M4 3v8a4 4 0 0 0 4 4h0a4 4 0 0 0 4-4V3"
          stroke={colors.primary}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M8 3v18"
          stroke={colors.primary}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M16 3v4a3 3 0 0 0 3 3h0"
          stroke={colors.primary}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M19 3v18"
          stroke={colors.primary}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

export function AppHeader() {
  return (
    <View style={styles.row}>
      <BrandIcon />
      <Text style={styles.name}>Menu Restriction Analyzer</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 8,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(168, 191, 163, 0.35)",
  },
  name: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: colors.accent,
  },
});
