import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { Card } from "./api";
import { C, F, eraLabel, toneFor } from "./theme";

const TYPE = { image: "Image", gif: "GIF", video: "Vidéo", text: "Réplique" } as const;

export function RefCard({ r, onPress }: { r: Card; onPress: () => void }) {
  const era = eraLabel(r.era);
  const tone = toneFor(r.slug);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { transform: [{ scale: 0.985 }] }]} accessibilityRole="button" accessibilityLabel={`${r.title}. ${r.description}`}>
      {r.media ? (
        <View>
          <Image source={{ uri: r.media.thumb }} style={[s.thumb, { backgroundColor: r.media.color ?? C.surface2 }]} resizeMode="cover" />
          {r.media.credit ? <Text style={s.credit}>{r.media.credit}</Text> : null}
        </View>
      ) : (
        <View style={[s.quoteBox, { backgroundColor: tone.bg }]}>
          <Text style={[s.quote, { color: tone.ink }]} numberOfLines={4}>{r.quote ? `« ${r.quote} »` : r.title}</Text>
        </View>
      )}
      <View style={s.body}>
        <Text style={s.title} numberOfLines={2}>{r.title}</Text>
        <Text style={s.meta} numberOfLines={1}>{[TYPE[r.type], era, r.origin].filter(Boolean).join(" · ")}</Text>
        {r.why?.length ? <Text style={s.why} numberOfLines={1}>{r.why.slice(0, 2).join(", ")}</Text> : null}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: 24, overflow: "hidden", marginBottom: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.06)" },
  thumb: { width: "100%", aspectRatio: 4 / 3 },
  credit: { position: "absolute", right: 10, bottom: 10, fontSize: 11, fontFamily: F.bodySemi, color: C.white, backgroundColor: "rgba(0,0,0,0.5)", paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8, overflow: "hidden" },
  quoteBox: { minHeight: 132, paddingHorizontal: 18, paddingVertical: 18, justifyContent: "flex-end" },
  quote: { fontSize: 22, lineHeight: 27, fontFamily: F.display, letterSpacing: -0.6 },
  body: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, gap: 4 },
  title: { fontSize: 16, fontFamily: F.bodyBold, color: C.ink },
  meta: { fontSize: 13, fontFamily: F.body, color: C.ink3 },
  why: { fontSize: 12, fontFamily: F.bodySemi, color: C.blueSoft },
});
