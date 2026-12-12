"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="container" id="contenu">
      <div className="empty" style={{ marginTop: "var(--s-8)" }}>
        <h1 style={{ fontSize: "var(--t-2xl)" }}>Quelque chose a coincé</h1>
        <p>Le serveur n&apos;a pas pu afficher cette page. L&apos;erreur est enregistrée.</p>
        <button className="btn btn-primary" onClick={reset}>Réessayer</button>
      </div>
    </main>
  );
}
