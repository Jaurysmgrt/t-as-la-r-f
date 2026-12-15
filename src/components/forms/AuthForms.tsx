"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, requestReset, resetPassword, signup, type FormState } from "@/app/actions/auth";

function Err({ state, field }: { state: FormState; field: string }) {
  const msg = state && !state.ok ? state.fields?.[field] : undefined;
  return msg ? <span className="form-error" id={`${field}-err`}>{msg}</span> : null;
}

function Status({ state }: { state: FormState }) {
  if (!state) return null;
  return state.ok ? <p className="form-ok" role="status">{state.message}</p> : <p className="form-error" role="alert">{state.error}</p>;
}

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="stack" noValidate>
      <input type="hidden" name="suite" value={next} />
      <div className="field">
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Mot de passe</label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
      </div>
      <Status state={state} />
      <button className="btn btn-primary" disabled={pending}>{pending ? "Connexion…" : "Se connecter"}</button>
      <p className="small muted">
        <Link href="/mot-de-passe">Mot de passe oublié ?</Link> · Pas de compte ? <Link href={`/inscription?suite=${encodeURIComponent(next)}`} className="nowrap">Créer un compte</Link>
      </p>
    </form>
  );
}

export function SignupForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signup, null);
  const inv = (f: string) => (state && !state.ok && state.fields?.[f] ? true : undefined);
  return (
    <form action={action} className="stack" noValidate>
      <input type="hidden" name="suite" value={next} />
      <div className="field">
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required aria-invalid={inv("email")} aria-describedby="email-err" />
        <Err state={state} field="email" />
      </div>
      <div className="field">
        <label htmlFor="username">Pseudo</label>
        <input id="username" name="username" className="input" autoComplete="username" required minLength={3} maxLength={30} aria-invalid={inv("username")} aria-describedby="username-err" />
        <span className="hint">Visible sur tes collections publiques.</span>
        <Err state={state} field="username" />
      </div>
      <div className="field">
        <label htmlFor="password">Mot de passe</label>
        <input id="password" name="password" type="password" className="input" autoComplete="new-password" required minLength={10} aria-invalid={inv("password")} aria-describedby="password-err" />
        <span className="hint">10 caractères minimum. Une phrase marche très bien.</span>
        <Err state={state} field="password" />
      </div>
      <label className="check">
        <input type="checkbox" name="terms" required />
        <span>J&apos;accepte les <Link href="/conditions">conditions</Link> et la <Link href="/confidentialite">politique de confidentialité</Link>.</span>
      </label>
      <Err state={state} field="terms" />
      <Status state={state} />
      <button className="btn btn-primary" disabled={pending}>{pending ? "Création…" : "Créer mon compte"}</button>
      <p className="small muted">Déjà inscrit ? <Link href={`/connexion?suite=${encodeURIComponent(next)}`}>Connecte-toi</Link></p>
    </form>
  );
}

export function ResetRequestForm() {
  const [state, action, pending] = useActionState(requestReset, null);
  return (
    <form action={action} className="stack">
      <div className="field">
        <label htmlFor="email">E-mail du compte</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
      </div>
      <Status state={state} />
      <button className="btn btn-primary" disabled={pending}>Recevoir un lien</button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword, null);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="jeton" value={token} />
      <div className="field">
        <label htmlFor="password">Nouveau mot de passe</label>
        <input id="password" name="password" type="password" className="input" autoComplete="new-password" required minLength={10} />
        <span className="hint">10 caractères minimum. Toutes tes autres sessions seront déconnectées.</span>
      </div>
      <Status state={state} />
      <button className="btn btn-primary" disabled={pending}>Enregistrer le mot de passe</button>
    </form>
  );
}
