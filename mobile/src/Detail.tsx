import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { api, type Detail as D } from "./api";
import { RefCard } from "./RefCard";
import { C, F, eraLabel, toneFor } from "./theme";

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
  if (!ref) return <View style={s.center}><ActivityIndicator color={C.blueSoft} /></View>;

  const quote = ref.quotes[0] ?? ref.quote;
  const tone = toneFor(ref.slug);
  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Pressable onPress={onBack} accessibilityRole="button" style={s.back}><Text style={s.backTxt}>‹ Retour</Text></Pressable>
      {ref.media ? (
        <Image source={{ uri: ref.media.original ?? ref.media.thumb }} style={[s.hero, { backgroundColor: ref.media.color ?? C.surface2 }]} resizeMode="contain" />
      ) : (
        <View style={[s.quoteHero, { backgroundColor: tone.bg }]}><Text style={[s.quoteBig, { color: tone.ink }]}>{quote ? `« ${quote} »` : ref.title}</Text></View>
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
      <Text style={s.btnTxt}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 18, paddingBottom: 60 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 24 },
  err: { color: C.ink, fontSize: 16, fontFamily: F.body, textAlign: "center" },
  back: { paddingVertical: 10, marginBottom: 6, alignSelf: "flex-start" },
  backTxt: { color: C.blueSoft, fontSize: 16, fontFamily: F.bodySemi },
  hero: { width: "100%", aspectRatio: 1, borderRadius: 28 },
  quoteHero: { borderRadius: 28, padding: 24, minHeight: 220, justifyContent: "flex-end" },
  quoteBig: { fontSize: 30, lineHeight: 36, fontFamily: F.display, letterSpacing: -1 },
  h1: { fontSize: 28, lineHeight: 34, fontFamily: F.display, color: C.ink, marginTop: 20, letterSpacing: -0.8 },
  h2: { fontSize: 19, fontFamily: F.display, color: C.ink, marginBottom: 12, letterSpacing: -0.4 },
  meta: { color: C.ink3, marginTop: 6, fontSize: 14, fontFamily: F.body },
  p: { color: C.ink2, fontSize: 16, lineHeight: 24, fontFamily: F.body, marginTop: 12 },
  faint: { color: C.ink3, fontSize: 13, fontFamily: F.body, marginTop: 12 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 22 },
  btn: { paddingHorizontal: 18, paddingVertical: 13, borderRadius: 999, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  btnPrimary: { backgroundColor: C.blue, borderColor: C.blue },
  btnTxt: { color: C.ink, fontFamily: F.bodySemi, fontSize: 15 },
  toast: { position: "absolute", left: 18, right: 18, bottom: 20, backgroundColor: C.white, borderRadius: 999, padding: 14 },
  toastTxt: { color: C.dark, textAlign: "center", fontFamily: F.bodySemi },
});
