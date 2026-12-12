"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Raccourcis clavier : « / » pour chercher, « h » pour une référence au hasard. */
export function Shortcuts() {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "/") {
        const input = document.querySelector<HTMLInputElement>(".bigsearch-input") ?? document.querySelector<HTMLInputElement>('[role="search"] input');
        if (input) {
          e.preventDefault();
          input.focus();
          input.select();
        }
      } else if (e.key === "h") {
        router.push("/hasard");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
  return null;
}
