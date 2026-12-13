import { InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold } from "@expo-google-fonts/instrument-sans";
import { Unbounded_600SemiBold, Unbounded_700Bold, useFonts } from "@expo-google-fonts/unbounded";
import Constants from "expo-constants";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { api, type Card } from "./src/api";
import { Detail } from "./src/Detail";
import { RefCard } from "./src/RefCard";
import { C, F } from "./src/theme";

/**
 * T'as la ref ? — application mobile. On décrit un souvenir flou, l'appli retrouve la référence,
 * puis on copie la réplique ou on partage la fiche. Toute la recherche (y compris sémantique) est faite par le serveur.
 */
export default function App() {
  const [fontsReady] = useFonts({ Unbounded_600SemiBold, Unbounded_700Bold, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold });
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Card[] | null>(null);
  const [home, setHome] = useState<Card[]>([]);
  const [hint, setHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stack, setStack] = useState<string[]>([]);
  const ctrl = useRef<AbortController | null>(null);

  useEffect(() => {
    api.trends().then((t) => setHome(t.popular)).catch(() => {});
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!stack.length) return false;
      setStack((s) => s.slice(0, -1));
      return true;
    });
    return () => sub.remove();
  }, [stack.length]);

  useEffect(() => {
    const term = q.trim();
    ctrl.current?.abort();
    if (term.length < 2) { setResults(null); setHint(null); setError(null); return; }
    const c = new AbortController();
    ctrl.current = c;
    const t = setTimeout(() => {
      setLoading(true);
      api.search(term, c.signal)
        .then((r) => {
          setResults(r.results);
          setError(null);
          setHint(r.didYouMean ? `Tu voulais dire « ${r.didYouMean} » ?` : r.confidence === "low" ? "Pas sûr de moi : précise un détail (une réplique, un lieu, une émotion)." : null);
        })
        .catch((e: Error) => { if (e.name !== "AbortError") setError("Impossible de joindre le serveur. Vérifie ta connexion."); })
        .finally(() => setLoading(false));
    }, 280);
    return () => clearTimeout(t);
  }, [q]);

  const open = (slug: string) => setStack((s) => [...s, slug]);
  const top = stack[stack.length - 1];

  if (!fontsReady) return <View style={s.root} />;

  return (
    <View style={[s.root, { paddingTop: Constants.statusBarHeight }]}>
      <StatusBar style="light" />
      {top ? (
        <Detail key={top} slug={top} onOpen={open} onBack={() => setStack((st) => st.slice(0, -1))} />
      ) : (
        <FlatList
          data={results ?? home}
          keyExtractor={(r) => r.slug}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.list}
          renderItem={({ item }) => <RefCard r={item} onPress={() => open(item.slug)} />}
          ListHeaderComponent={
            <View>
              <Text style={s.brand}>T&apos;as la ref ?</Text>
              <Text style={s.lead}>Décris ce dont tu te souviens, même mal.</Text>
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder="le chien dans le feu qui dit que ça va…"
                placeholderTextColor="#6B7096"
                style={s.input}
                returnKeyType="search"
                autoCorrect={false}
                accessibilityLabel="Rechercher une référence"
              />
              <View style={s.row}>
                <Pressable
                  style={s.chip}
                  accessibilityRole="button"
                  onPress={() => api.random().then((r) => r.results[0] && open(r.results[0].slug)).catch(() => setError("Impossible de joindre le serveur."))}
                >
                  <Text style={s.chipTxt}>Au hasard</Text>
                </Pressable>
                {loading ? <ActivityIndicator color={C.blueSoft} /> : null}
              </View>
              {error ? <Text style={s.err}>{error}</Text> : null}
              {hint ? <Text style={s.hint}>{hint}</Text> : null}
              <Text style={s.section}>{results ? (results.length ? `${results.length} résultat${results.length > 1 ? "s" : ""}` : "Rien trouvé. Essaie avec d'autres mots.") : "Les plus partagées"}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  list: { padding: 18, paddingBottom: 40 },
  brand: { fontSize: 26, fontFamily: F.displayBold, color: C.ink, letterSpacing: -1, marginTop: 10 },
  lead: { fontSize: 16, fontFamily: F.body, color: C.ink2, marginTop: 6, marginBottom: 16 },
  input: { backgroundColor: C.white, borderRadius: 999, paddingHorizontal: 22, paddingVertical: 17, fontSize: 17, fontFamily: F.body, color: C.dark },
  row: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14 },
  chip: { backgroundColor: C.blue, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 999 },
  chipTxt: { color: C.white, fontFamily: F.bodySemi, fontSize: 15 },
  err: { color: "#FF5C7A", fontFamily: F.body, marginTop: 12 },
  hint: { color: C.blueSoft, fontFamily: F.body, marginTop: 12 },
  section: { fontSize: 15, fontFamily: F.display, color: C.ink, marginTop: 26, marginBottom: 12, letterSpacing: -0.3 },
});
