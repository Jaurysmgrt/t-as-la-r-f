/** Types partagés client/serveur. */
export interface CardRef {
  id: string;
  slug: string;
  title: string;
  description: string;
  media_type: "image" | "gif" | "video" | "text";
  language: string;
  era_start: number | null;
  era_end: number | null;
  origin_label: string | null;
  origin_status: "confirmed" | "estimated" | "unknown";
  primary_media_id: string | null;
  thumb_key: string | null;
  media_kind: string | null;
  width: number | null;
  height: number | null;
  dominant_color: string | null;
  has_alpha: boolean | null;
  quote: string | null;
  views: number;
  is_sticker: boolean;
  sensitive: boolean;
  thumb_url: string | null;
  preview_url: string | null;
  embed_provider: string | null;
  attribution: string | null;
}
