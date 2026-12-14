"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { SearchBox } from "./SearchBox";

/** Barre de recherche de l'en-tête, présente sur toutes les pages ; reprend la requête en cours sur /recherche. */
export function HeaderSearch() {
  const pathname = usePathname();
  const params = useSearchParams();
  const q = pathname === "/recherche" ? (params.get("q") ?? "") : "";
  return <SearchBox key={`${pathname}:${q}`} initial={q} />;
}
