import Link from "next/link";

export function MeTabs({ current }: { current: "favoris" | "collections" | "historique" | "contributions" | "parametres" }) {
  const tabs = [
    ["favoris", "/moi", "Favoris"],
    ["collections", "/moi?vue=collections", "Collections"],
    ["historique", "/moi?vue=historique", "Historique"],
    ["contributions", "/moi/contributions", "Contributions"],
    ["parametres", "/moi/parametres", "Paramètres"],
  ] as const;
  return (
    <nav className="tabs" aria-label="Ma bibliothèque">
      {tabs.map(([k, href, label]) => (
        <Link key={k} href={href} aria-current={current === k ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
