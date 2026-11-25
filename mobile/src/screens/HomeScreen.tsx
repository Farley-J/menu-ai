import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { AppHeader } from "../components/AppHeader";
import {
  checkBackendHealth,
  getApiBaseUrl,
  type MenuImage,
} from "../lib/api";
import { RESTRICTIONS, type RestrictionId } from "../lib/restrictions";
import { colors } from "../lib/theme";

type HomeScreenProps = {
  onAnalyze: (image: MenuImage, restrictions: RestrictionId[]) => void;
};

export function HomeScreen({ onAnalyze }: HomeScreenProps) {
  const [image, setImage] = useState<MenuImage | null>(null);
  const [selected, setSelected] = useState<RestrictionId[]>([]);
  const [backendOk, setBackendOk] = useState<boolean | null>(null);
  const [backendDetail, setBackendDetail] = useState(getApiBaseUrl());

  const canAnalyze = image !== null && selected.length > 0;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await checkBackendHealth();
      if (cancelled) {
        return;
      }
      setBackendOk(result.ok);
      setBackendDetail(result.detail);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function toggle(id: RestrictionId) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Caméra requise",
        "Autorise l’accès à la caméra pour photographier le menu.",
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: false,
    });

    if (result.canceled || !result.assets[0]) {
      return;
    }

    const asset = result.assets[0];
    const mimeType = asset.mimeType ?? "image/jpeg";
    const extension = mimeType.includes("png")
      ? "png"
      : mimeType.includes("webp")
        ? "webp"
        : "jpg";

    setImage({
      uri: asset.uri,
      name: asset.fileName ?? `menu.${extension}`,
      mimeType,
    });
  }

  async function pickFromLibrary() {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Photos requises",
        "Autorise l’accès à la galerie pour choisir une photo de menu.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
    });

    if (result.canceled || !result.assets[0]) {
      return;
    }

    const asset = result.assets[0];
    const mimeType = asset.mimeType ?? "image/jpeg";
    setImage({
      uri: asset.uri,
      name: asset.fileName ?? "menu.jpg",
      mimeType,
    });
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <AppHeader />
      <Text
        style={[
          styles.apiHint,
          backendOk === true && styles.apiOk,
          backendOk === false && styles.apiBad,
        ]}
      >
        {backendOk === null
          ? `Connexion… ${getApiBaseUrl()}`
          : backendOk
            ? `Serveur OK · ${backendDetail}`
            : `Serveur KO · ${backendDetail}`}
      </Text>

      <Text style={styles.section}>Photo du menu</Text>
      {image ? (
        <View style={styles.previewCard}>
          <Image source={{ uri: image.uri }} style={styles.preview} />
          <Pressable onPress={() => setImage(null)} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>Retirer</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.photoActions}>
          <Pressable onPress={takePhoto} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Prendre une photo</Text>
          </Pressable>
          <Pressable onPress={pickFromLibrary} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>Choisir dans la galerie</Text>
          </Pressable>
        </View>
      )}

      <Text style={styles.section}>Restrictions alimentaires</Text>
      <View style={styles.grid}>
        {RESTRICTIONS.map((item) => {
          const checked = selected.includes(item.id);
          return (
            <Pressable
              key={item.id}
              onPress={() => toggle(item.id)}
              style={[styles.chip, checked && styles.chipSelected]}
            >
              <Text style={styles.chipText}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {!canAnalyze && (
        <Text style={styles.hint}>
          {!image
            ? "Prends ou choisis une photo pour continuer."
            : "Sélectionne au moins une restriction."}
        </Text>
      )}

      <Pressable
        disabled={!canAnalyze}
        onPress={() => {
          if (!image || selected.length === 0) {
            return;
          }
          onAnalyze(image, selected);
        }}
        style={[styles.analyzeBtn, !canAnalyze && styles.analyzeBtnDisabled]}
      >
        <Text style={styles.analyzeBtnText}>Analyser le menu</Text>
      </Pressable>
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
  apiHint: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 4,
  },
  apiOk: {
    color: colors.success,
  },
  apiBad: {
    color: colors.danger,
  },
  section: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: colors.textSecondary,
    textAlign: "center",
  },
  photoActions: {
    gap: 10,
  },
  previewCard: {
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  preview: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    backgroundColor: colors.border,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: colors.surface,
  },
  secondaryBtnText: {
    color: colors.textPrimary,
    fontWeight: "600",
    fontSize: 14,
  },
  grid: {
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: "#E8F0EC",
  },
  chipText: {
    color: colors.textPrimary,
    fontSize: 14,
    textAlign: "center",
  },
  hint: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: "center",
  },
  analyzeBtn: {
    marginTop: 8,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
  },
  analyzeBtnDisabled: {
    opacity: 0.45,
  },
  analyzeBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
});
