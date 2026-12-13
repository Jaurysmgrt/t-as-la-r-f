import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { Card } from "./api";
import { C, eraLabel, toneFor } from "./theme";

const TYPE = { image: "Image", gif: "GIF", video: "Vidéo", text: "Réplique" } as const;

export function RefCard({ r, onPress }: { r: Card; onPress: () => void }) {
  const era = eraLabel(r.era);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel={`${r.title}. ${r.description}`}>
      {r.media ? (
        <View>
          <Image source={{ uri: r.media.thumb }} style={[s.thumb, { backgroundColor: r.media.color ?? C.paper2 }]} resizeMode="cover" />
          {r.media.credit ? <Text style={s.credit}>{r.media.credit}</Text> : null}
        </View>
      ) : (
        <View style={[s.quoteBox, { backgroundColor: toneFor(r.slug) }]}>
          <Text style={s.quote} numberOfLines={4}>{r.quote ? `« ${r.quote} »` : r.title}</Text>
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
  card: { backgroundColor: C.white, borderRadius: 18, overflow: "hidden", marginBottom: 14, borderWidth: 1, borderColor: C.paper2 },
  thumb: { width: "100%", aspectRatio: 4 / 3 },
  credit: { position: "absolute", right: 8, bottom: 8, fontSize: 11, color: C.paper, backgroundColor: "rgba(22,26,51,0.72)", paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, overflow: "hidden" },
  quoteBox: { minHeight: 120, padding: 20, justifyContent: "center" },
  quote: { fontSize: 24, lineHeight: 28, fontWeight: "800", color: C.ink, letterSpacing: -0.5 },
  body: { padding: 14, gap: 4 },
  title: { fontSize: 17, fontWeight: "700", color: C.ink },
  meta: { fontSize: 13, color: C.inkSoft },
  why: { fontSize: 12, color: C.cobalt },
});
