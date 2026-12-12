import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container" id="contenu">
      <div className="empty" style={{ marginTop: "var(--s-8)" }}>
        <h1 style={{ fontSize: "var(--t-2xl)" }}>Cette page n&apos;a pas la ref</h1>
        <p>Le lien est peut-être ancien, ou la référence a été retirée.</p>
        <div style={{ display: "flex", gap: 8 }}>
          <Link className="btn btn-primary" href="/">Retour à la recherche</Link>
          <Link className="btn" href="/hasard" prefetch={false}>Une ref au hasard</Link>
        </div>
      </div>
    </main>
  );
}
