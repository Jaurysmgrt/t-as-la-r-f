import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { api, type Detail as D } from "./api";
import { RefCard } from "./RefCard";
import { C, eraLabel, toneFor } from "./theme";

const ORIGIN = { confirmed: "Origine confirmée", estimated: "Origine estimée", unknown: "Origine inconnue" } as const;

export function Detail({ slug, onOpen, onBack }: { slug: string; onOpen: (slug: string) => void; onBack: () => void }) {
  const [ref, setRef] = useState<D | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    api.ref(slug).then((r) => alive && setRef(r)).catch((e: Error) => alive && setError(e.message));
    return () => { alive = false; };
  }, [slug]);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 1800); };

  if (error) return <View style={s.center}><Text style={s.err}>{error}</Text><Btn label="Retour" onPress={onBack} /></View>;
  if (!ref) return <View style={s.center}><ActivityIndicator color={C.cobalt} /></View>;

  const quote = ref.quotes[0] ?? ref.quote;
  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Pressable onPress={onBack} accessibilityRole="button" style={s.back}><Text style={s.backTxt}>‹ Retour</Text></Pressable>
      {ref.media ? (
        <Image source={{ uri: ref.media.original ?? ref.media.thumb }} style={[s.hero, { backgroundColor: ref.media.color ?? C.paper2 }]} resizeMode="contain" />
      ) : (
        <View style={[s.quoteHero, { backgroundColor: toneFor(ref.slug) }]}><Text style={s.quoteBig}>{quote ? `« ${quote} »` : ref.title}</Text></View>
      )}
      {ref.media?.credit ? <Text style={s.faint}>Média affiché depuis {ref.media.credit}</Text> : null}
      <Text style={s.h1}>{ref.title}</Text>
      <Text style={s.meta}>{[eraLabel(ref.era), ref.origin, ORIGIN[ref.originStatus]].filter(Boolean).join(" · ")}</Text>
      <Text style={s.p}>{ref.description}</Text>
      {ref.context ? <Text style={s.p}>{ref.context}</Text> : null}

      <View style={s.actions}>
        {quote ? <Btn primary label="Copier la réplique" onPress={async () => { await Clipboard.setStringAsync(quote); flash("Réplique copiée"); }} /> : null}
        <Btn label="Partager" onPress={() => Share.share({ message: `${quote ? `« ${quote} » ` : ""}${ref.url}`, url: ref.url })} />
        <Btn label="Copier le lien" onPress={async () => { await Clipboard.setStringAsync(ref.url); flash("Lien copié"); }} />
        {ref.externalUrl ? <Btn label="Voir l'original" onPress={() => Linking.openURL(ref.externalUrl!)} /> : null}
      </View>

      {ref.aliases.length ? <Text style={s.faint}>Aussi appelée : {ref.aliases.join(", ")}</Text> : null}
      {ref.related.length ? (
        <View style={{ marginTop: 22 }}>
          <Text style={s.h2}>À voir aussi</Text>
          {ref.related.slice(0, 6).map((r) => <RefCard key={`${r.kind}-${r.slug}`} r={r} onPress={() => onOpen(r.slug)} />)}
        </View>
      ) : null}
      {toast ? <View style={s.toast}><Text style={s.toastTxt}>{toast}</Text></View> : null}
    </ScrollView>
  );
}

function Btn({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.btn, primary && s.btnPrimary, pressed && { opacity: 0.8 }]}>
      <Text style={[s.btnTxt, primary && { color: C.white }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, paddingBottom: 60 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 24 },
  err: { color: C.ink, fontSize: 16, textAlign: "center" },
  back: { paddingVertical: 8, marginBottom: 6 },
  backTxt: { color: C.cobalt, fontSize: 16, fontWeight: "600" },
  hero: { width: "100%", aspectRatio: 1, borderRadius: 20 },
  quoteHero: { borderRadius: 20, padding: 26, minHeight: 200, justifyContent: "center" },
  quoteBig: { fontSize: 32, lineHeight: 36, fontWeight: "800", color: C.ink, letterSpacing: -0.8 },
  h1: { fontSize: 28, fontWeight: "800", color: C.ink, marginTop: 18, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: "700", color: C.ink, marginBottom: 10 },
  meta: { color: C.inkSoft, marginTop: 4, fontSize: 14 },
  p: { color: C.ink, fontSize: 16, lineHeight: 23, marginTop: 12 },
  faint: { color: C.inkSoft, fontSize: 13, marginTop: 10 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 20 },
  btn: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 999, backgroundColor: C.white, borderWidth: 1, borderColor: C.periwinkle },
  btnPrimary: { backgroundColor: C.cobalt, borderColor: C.cobalt },
  btnTxt: { color: C.ink, fontWeight: "600", fontSize: 15 },
  toast: { position: "absolute", left: 18, right: 18, bottom: 20, backgroundColor: C.ink, borderRadius: 14, padding: 14 },
  toastTxt: { color: C.paper, textAlign: "center", fontWeight: "600" },
});
