"use client";

import { useActionState } from "react";
import { changePassword, deleteAccount, updateProfile } from "@/app/actions/account";
import { logout } from "@/app/actions/auth";

type S = { ok: true; message?: string } | { ok: false; error: string } | null;
const Status = ({ s }: { s: S }) => (s ? (s.ok ? <p className="form-ok" role="status">{s.message}</p> : <p className="form-error" role="alert">{s.error}</p>) : null);

export function ProfileForm({ initial }: { initial: { display_name: string; bio: string; save_history: boolean; public_favorites: boolean } }) {
  const [s, action, pending] = useActionState(updateProfile, null);
  return (
    <form action={action} className="stack">
      <div className="field">
        <label htmlFor="display_name">Nom affiché</label>
        <input id="display_name" name="display_name" className="input" defaultValue={initial.display_name} maxLength={50} />
      </div>
      <div className="field">
        <label htmlFor="bio">Bio</label>
        <textarea id="bio" name="bio" className="textarea" defaultValue={initial.bio} maxLength={280} />
        <span className="hint">Facultatif, 280 caractères maximum.</span>
      </div>
      <div className="field">
        <label htmlFor="avatar">Avatar</label>
        <input id="avatar" name="avatar" type="file" accept="image/png,image/jpeg,image/webp" className="input" />
      </div>
      <label className="check"><input type="checkbox" name="save_history" defaultChecked={initial.save_history} /> Garder l&apos;historique de mes recherches</label>
      <label className="check"><input type="checkbox" name="public_favorites" defaultChecked={initial.public_favorites} /> Montrer mes favoris sur mon profil public</label>
      <Status s={s} />
      <button className="btn btn-primary" disabled={pending}>Enregistrer</button>
    </form>
  );
}

export function PasswordForm() {
  const [s, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="stack">
      <div className="field"><label htmlFor="current">Mot de passe actuel</label><input id="current" name="current" type="password" className="input" autoComplete="current-password" required /></div>
      <div className="field"><label htmlFor="next">Nouveau mot de passe</label><input id="next" name="next" type="password" className="input" autoComplete="new-password" minLength={10} required /></div>
      <Status s={s} />
      <button className="btn" disabled={pending}>Changer le mot de passe</button>
    </form>
  );
}

export function DeleteAccountForm() {
  const [s, action, pending] = useActionState(deleteAccount, null);
  return (
    <form action={action} className="stack">
      <p className="small muted">Supprime ton compte, tes favoris, tes collections et ton historique. Tes contributions validées restent au catalogue, sans ton nom. C&apos;est définitif.</p>
      <div className="field"><label htmlFor="del-pw">Mot de passe</label><input id="del-pw" name="password" type="password" className="input" autoComplete="current-password" required /></div>
      <div className="field"><label htmlFor="confirm">Tape SUPPRIMER</label><input id="confirm" name="confirm" className="input" required autoComplete="off" /></div>
      <Status s={s} />
      <button className="btn btn-danger" disabled={pending}>Supprimer mon compte</button>
    </form>
  );
}

export function LogoutButton() {
  return (
    <form action={logout}>
      <button className="btn">Se déconnecter</button>
    </form>
  );
}
