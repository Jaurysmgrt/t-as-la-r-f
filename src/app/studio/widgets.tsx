"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "@/components/client/toast";
import type { ActionResult } from "@/app/actions/result";
import { ackAlert, bulkSetStatus } from "./actions";

type Act = () => Promise<ActionResult<unknown>>;

/** Bouton qui exécute une action serveur, affiche le résultat et rafraîchit la page. */
export function ActButton({
  action,
  label,
  className = "btn btn-sm",
  confirm,
  onDone,
  redirectTo,
}: {
  action: Act;
  label: React.ReactNode;
  className?: string;
  confirm?: string;
  onDone?: (r: ActionResult<unknown>) => void;
  redirectTo?: string;
}) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          const r = await action();
          toast(r.ok ? (r.message ?? "Fait") : r.error);
          onDone?.(r);
          if (r.ok && redirectTo) router.push(redirectTo);
          else router.refresh();
        });
      }}
    >
      {pending ? "…" : label}
    </button>
  );
}

/** Formulaire branché sur une action serveur (FormData), avec retour et rafraîchissement. */
export function ActForm({
  action,
  children,
  className = "stack",
  reset = false,
  redirectTo,
  style,
}: {
  action: (fd: FormData) => Promise<ActionResult<unknown>>;
  children: React.ReactNode;
  className?: string;
  reset?: boolean;
  redirectTo?: (data: unknown) => string | null;
  style?: React.CSSProperties;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<ActionResult<unknown> | null>(null);
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      className={className}
      style={style}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r = await action(fd);
          setMsg(r);
          toast(r.ok ? (r.message ?? "Enregistré") : r.error);
          if (r.ok) {
            if (reset) ref.current?.reset();
            const to = redirectTo?.(r.data);
            if (to) router.push(to);
            else router.refresh();
          }
        });
      }}
    >
      <fieldset disabled={pending} style={{ border: 0, padding: 0, margin: 0, display: "contents" }}>
        {children}
      </fieldset>
      {msg && !msg.ok && <p className="form-error" role="alert">{msg.error}</p>}
    </form>
  );
}

export function AckAlertButton({ id }: { id: number }) {
  return <ActButton action={() => ackAlert(id)} label="Classer" className="btn btn-sm btn-ghost" />;
}

/** Sélection multiple + actions groupées sur le catalogue. */
export function BulkBar({ formId }: { formId: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (status: "published" | "archived" | "draft") => {
    const form = document.getElementById(formId) as HTMLFormElement | null;
    const ids = form ? new FormData(form).getAll("sel").map(String) : [];
    if (!ids.length) return toast("Coche au moins une référence.");
    if (status === "archived" && !window.confirm(`Archiver ${ids.length} référence(s) ? Elles ne seront plus visibles.`)) return;
    start(async () => {
      const r = await bulkSetStatus(ids, status);
      toast(r.ok ? r.message! : r.error);
      router.refresh();
    });
  };
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      <span className="small muted" style={{ alignSelf: "center" }}>Sélection :</span>
      <button className="btn btn-sm" disabled={pending} onClick={() => run("published")}>Publier</button>
      <button className="btn btn-sm" disabled={pending} onClick={() => run("draft")}>Repasser en brouillon</button>
      <button className="btn btn-sm btn-danger" disabled={pending} onClick={() => run("archived")}>Archiver</button>
    </div>
  );
}

export function SelectAll({ formId }: { formId: string }) {
  return (
    <input
      type="checkbox"
      aria-label="Tout sélectionner"
      onChange={(e) => {
        document.querySelectorAll<HTMLInputElement>(`#${formId} input[name="sel"]`).forEach((c) => (c.checked = e.target.checked));
      }}
    />
  );
}
