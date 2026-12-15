"use client";

import { useEffect } from "react";

/** Raccourci clavier : « / » pour aller à la recherche (hors champs de saisie). */
export function Shortcuts() {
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
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}
