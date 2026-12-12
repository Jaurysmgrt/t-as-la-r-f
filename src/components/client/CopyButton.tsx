"use client";

import { Icon } from "../Icon";
import { toast } from "./toast";

export function CopyButton({ text, label, done = "Copié", className = "btn" }: { text: string; label: string; done?: string; className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text.startsWith("/") ? window.location.origin + text : text);
          toast(done);
        } catch {
          toast("Copie impossible ici.");
        }
      }}
    >
      <Icon name="link" size={18} /> {label}
    </button>
  );
}
