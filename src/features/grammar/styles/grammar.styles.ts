import { StyleSheet } from "react-native";
import { createThemedStyles } from '@/features/theme/theme-context';

export const s = createThemedStyles(StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F4F7FB" },
  scrollContent: { paddingBottom: 28 },
  container: {
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingTop: 12,
  },

  backRow: { paddingVertical: 8, marginBottom: 12, alignSelf: "flex-start" },
  backText: { color: "#176B57", fontWeight: "800", fontSize: 13 },
  header: { marginBottom: 20 },
  eyebrow: {
    color: "#16836B",
    fontWeight: "900",
    fontSize: 10,
    letterSpacing: 1.5,
    marginBottom: 7,
  },
  title: {
    color: "#172E2A",
    fontWeight: "900",
    fontSize: 25,
    letterSpacing: -0.5,
  },
  subtitle: { color: "#74817E", fontSize: 13, lineHeight: 19, marginTop: 6 },

  stateCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E8EDF0",
    padding: 20,
    gap: 10,
    alignItems: "center",
  },
  stateText: {
    color: "#74817E",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
  errorText: {
    color: "#B42318",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
  actionButton: {
    backgroundColor: "#176B57",
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 9,
  },
  actionButtonText: { color: "#fff", fontSize: 11, fontWeight: "800" },

  list: { gap: 14 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#E8EDF0",
    padding: 18,
  },
  cardTitle: { color: "#176B57", fontWeight: "900", fontSize: 17 },
  cardContent: {
    color: "#44524F",
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
  },
  exampleSection: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#EEF1F2",
  },
  exampleHeading: {
    color: "#44524F",
    fontWeight: "800",
    fontSize: 12,
    marginBottom: 10,
  },
  exampleBox: {
    backgroundColor: "#F4F7FB",
    borderRadius: 13,
    padding: 14,
    marginBottom: 10,
  },
  exampleHead: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  exampleKorean: { color: "#172E2A", fontWeight: "800", fontSize: 16 },
  exampleMeaning: { color: "#5B6A66", fontSize: 13, marginTop: 4 },
}));
