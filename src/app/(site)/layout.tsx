import Link from "next/link";
import { Suspense } from "react";
import Script from "next/script";
import { ConsentBanner, ConsentLink } from "@/components/client/ConsentBanner";
import { NavProgress } from "@/components/client/NavProgress";
import { HeaderSearch } from "@/components/client/HeaderSearch";
import { SearchBox } from "@/components/client/SearchBox";
import { Shortcuts } from "@/components/client/Shortcuts";
import { NavLinks, TabBar } from "@/components/client/TabBar";
import { currentUser } from "@/server/auth";
import { can } from "@/server/permissions";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <>
      <header className="site-header">
        <div className="container">
          <Link href="/" className="wordmark" aria-label="Trouve ta ref — accueil">
            Trouve ta <b>ref</b>
          </Link>
          <div className="header-search">
            <Suspense fallback={<SearchBox />}>
              <HeaderSearch />
            </Suspense>
          </div>
          <nav className="nav" aria-label="Rubriques">
            <NavLinks
              links={[
                { href: "/explorer", label: "Explorer", wide: true },
                { href: "/epoques", label: "Époques", wide: true },
                { href: "/tendances", label: "Tendances", wide: true },
                { href: "/stickers", label: "Stickers", wide: true },
                { href: "/proposer", label: "Proposer", wide: true },
              ]}
            />
            {user && can(user.role, "studio.access") && (
              <Link href="/studio" className="nav-wide">
                Studio
              </Link>
            )}
            {user ? (
              <Link href="/moi" aria-label={`Ma biblio (${user.displayName ?? user.username})`}>Ma biblio</Link>
            ) : (
              <Link href="/connexion">Connexion</Link>
            )}
          </nav>
        </div>
      </header>
      <main id="contenu">{children}</main>
      <footer className="site-footer">
        <div className="container">
          <div className="stack">
            <span className="wordmark">
              Trouve ta <b>ref</b>
            </span>
            <p className="small" style={{ maxWidth: "40ch" }}>
              Le moteur de recherche des références d&apos;Internet. Les médias restent la propriété de leurs auteurs.
            </p>
          </div>
          <nav aria-label="Pied de page">
            <Link href="/a-propos">À propos</Link>
            <Link href="/collections">Collections</Link>
            <Link href="/epoques">Époques</Link>
            <Link href="/droits">Droits d&apos;auteur et retrait</Link>
            <Link href="/conditions">Conditions d&apos;utilisation</Link>
            <Link href="/confidentialite">Confidentialité</Link>
            <Link href="/cookies">Cookies</Link>
            <Link href="/mentions-legales">Mentions légales</Link>
            <Link href="/contact">Contact</Link>
            <ConsentLink />
          </nav>
        </div>
      </footer>
      <TabBar />
      <ConsentBanner />
      {process.env.NEXT_PUBLIC_ADSENSE_CLIENT && (
        <Script
          async
          strategy="lazyOnload"
          crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT}`}
        />
      )}
      <Shortcuts />
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>
    </>
  );
}
