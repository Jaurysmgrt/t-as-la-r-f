"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavItem { href: string; label: string; count?: number }
export interface NavGroup { title: string; items: NavItem[] }

export function StudioNav({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  return (
    <nav className="studio-nav" aria-label="Studio">
      {groups.map((g) => (
        <div key={g.title} style={{ display: "grid", gap: 2 }}>
          <p>{g.title}</p>
          {g.items.map((i) => {
            const current = i.href === "/studio" ? path === "/studio" : path.startsWith(i.href);
            return (
              <Link key={i.href} href={i.href} aria-current={current ? "page" : undefined}>
                <span>{i.label}</span>
                {!!i.count && <span className="count">{i.count}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
