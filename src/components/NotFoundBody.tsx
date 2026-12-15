import Link from "next/link";

export function NotFoundBody() {
  return (
    <div className="container">
      <div className="empty notfound">
        <h1 style={{ fontSize: "var(--t-2xl)" }}>Cette page n&apos;a pas la ref</h1>
        <p>Le lien est peut-être ancien, ou la référence a été retirée. Cherche-la avec la barre du haut, ou laisse-toi surprendre.</p>
        <div className="notfound-actions">
          <Link className="btn btn-primary" href="/">Retour à l&apos;accueil</Link>
          <Link className="btn" href="/hasard" prefetch={false}>Une ref au hasard</Link>
        </div>
      </div>
    </div>
  );
}
