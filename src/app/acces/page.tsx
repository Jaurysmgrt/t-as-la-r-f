export const metadata = { title: "Accès privé", robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  code: "Ce n'est pas le bon code. Vérifie l'orthographe et réessaie.",
  trop: "Trop d'essais. Réessaie dans un quart d'heure.",
};

export default async function Acces({ searchParams }: { searchParams: Promise<{ suite?: string; erreur?: string }> }) {
  const { suite = "/", erreur } = await searchParams;
  return (
    <main id="contenu" className="gate">
      <form method="post" action="/api/acces" className="gate-card">
        <p className="wordmark" aria-hidden="true">
          T&apos;as la ref <b>?</b>
        </p>
        <h1>Accès privé</h1>
        <p className="muted">Le site n&apos;est pas encore public. Entre le code pour y accéder : il sera retenu sur cet appareil.</p>
        <input type="hidden" name="suite" value={suite} />
        <label htmlFor="code" className="sr-only">Code d&apos;accès</label>
        <input id="code" name="code" type="password" required autoComplete="current-password" autoFocus placeholder="Code d'accès" className="gate-input" />
        {erreur && ERRORS[erreur] && <p className="gate-error" role="alert">{ERRORS[erreur]}</p>}
        <button type="submit" className="btn btn-primary btn-lg">Entrer</button>
      </form>
    </main>
  );
}
