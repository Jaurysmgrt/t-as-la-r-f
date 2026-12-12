"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "@/components/client/toast";
import { confirm2fa, start2fa } from "../actions";

export function TwoFactor({ enabled, verified }: { enabled: boolean; verified: boolean }) {
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [code, setCode] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const submit = () =>
    start(async () => {
      const r = await confirm2fa(code);
      toast(r.ok ? r.message! : r.error);
      if (r.ok) {
        setSetup(null);
        setCode("");
        router.push("/studio");
      }
    });
  return (
    <section className="panel" style={{ maxWidth: 520 }}>
      <h2>{enabled ? "Double authentification activée" : "Activer la double authentification"}</h2>
      {enabled && <p className="small"><span className={`status ${verified ? "ok" : "warn"}`}>{verified ? "Session du studio validée" : "Code requis pour cette session"}</span></p>}
      {setup && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qr} alt="Code QR à scanner avec l'application d'authentification" width={220} height={220} style={{ borderRadius: 12, background: "#fff" }} />
          <p className="small">Ou saisis la clé : <code style={{ userSelect: "all" }}>{setup.secret}</code></p>
        </>
      )}
      {(enabled || setup) && (
        <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="toolbar" style={{ marginBottom: 0 }}>
          <div className="field"><label htmlFor="code">Code à 6 chiffres</label><input id="code" className="input" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} required /></div>
          <button className="btn btn-primary" disabled={pending}>{enabled && !setup ? "Valider la session" : "Confirmer"}</button>
        </form>
      )}
      <button
        className="btn"
        disabled={pending}
        onClick={() => {
          if (enabled && !window.confirm("Générer une nouvelle clé désactive l'ancienne. Continuer ?")) return;
          start(async () => {
            const r = await start2fa();
            if (r.ok) setSetup(r.data!);
            else toast(r.error);
          });
        }}
      >
        {enabled ? "Changer d'appareil" : "Générer un code QR"}
      </button>
    </section>
  );
}
