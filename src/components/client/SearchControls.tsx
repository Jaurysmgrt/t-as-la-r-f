"use client";

import { useRouter } from "next/navigation";

/** Tri des résultats : un menu compact plutôt que quatre pastilles. */
export function SortSelect({ options, current, hrefs }: { options: [string, string][]; current: string; hrefs: Record<string, string> }) {
  const router = useRouter();
  return (
    <label className="sort-select">
      <span className="sr-only">Trier par</span>
      <select className="select" value={current} onChange={(e) => router.push(hrefs[e.target.value])}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

/** Ferme la feuille de filtres sur mobile. */
export function FiltersDone({ label }: { label: string }) {
  return (
    <button type="button" className="btn btn-primary filters-done" onClick={(e) => e.currentTarget.closest("details")?.removeAttribute("open")}>
      {label}
    </button>
  );
}
