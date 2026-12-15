"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "../Icon";

const TABS = [
  { href: "/", label: "Accueil", icon: "home" },
  { href: "/explorer", label: "Explorer", icon: "compass" },
  { href: "/tendances", label: "Tendances", icon: "trend" },
  { href: "/proposer", label: "Proposer", icon: "plus" },
  { href: "/moi", label: "Ma biblio", icon: "bookmark" },
];

/** Navigation principale sur mobile, à portée de pouce. */
export function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar" aria-label="Navigation principale">
      {TABS.map((t) => {
        const current = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} aria-current={current ? "page" : undefined}>
            <Icon name={t.icon} />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function NavLinks({ links }: { links: { href: string; label: string; wide?: boolean }[] }) {
  const path = usePathname();
  return (
    <>
      {links.map((l) => (
        <Link key={l.href} href={l.href} className={l.wide ? "nav-wide" : undefined} aria-current={path.startsWith(l.href) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </>
  );
}
