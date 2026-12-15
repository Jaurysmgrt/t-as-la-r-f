"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Barre de progression en haut de l'écran : elle part dès qu'on touche un lien interne
 * et s'arrête quand la nouvelle page est là. Le site répond tout de suite, même si la page met un instant.
 */
export function NavProgress() {
  const path = usePathname();
  const params = useSearchParams();
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      setPending(true);
    };
    const onSubmit = (e: SubmitEvent) => {
      const f = e.target as HTMLFormElement;
      if ((f.method || "get").toLowerCase() === "get" && f.action.startsWith(location.origin)) setPending(true);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("submit", onSubmit);
    };
  }, []);

  // La page a changé : on arrête la barre (et au pire au bout de 12 s)
  useEffect(() => {
    const t = setTimeout(() => setPending(false), 0);
    return () => clearTimeout(t);
  }, [path, params]);
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => setPending(false), 12000);
    return () => clearTimeout(t);
  }, [pending]);

  return <div className={pending ? "navbar-progress is-on" : "navbar-progress"} aria-hidden="true" />;
}
