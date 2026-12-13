import "@/server/heavy/media-runtime";
import type { Metadata } from "next";
import Link from "next/link";
import { ContributeForm } from "@/components/forms/ContributeForm";
import { currentUser } from "@/server/auth";

export const metadata: Metadata = { title: "Proposer une référence" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ titre?: string; ref?: string }> }) {
  const sp = await searchParams;
  const user = await currentUser();
  return (
    <div className="container">
      <header className="page-head">
        <h1>Proposer une référence</h1>
        <p>Il manque un meme, une réplique, une vidéo oubliée ? Décris-la. Chaque proposition est relue avant publication.</p>
      </header>
      {user ? (
        <ContributeForm initialTitle={sp.titre ?? ""} targetRef={sp.ref ?? ""} />
      ) : (
        <div className="empty" style={{ marginTop: "var(--s-6)" }}>
          <h3>Connecte-toi pour proposer</h3>
          <p>Un compte permet de suivre l&apos;examen de tes propositions et d&apos;éviter le spam.</p>
          <Link className="btn btn-primary" href={`/connexion?suite=${encodeURIComponent(`/proposer${sp.titre ? `?titre=${encodeURIComponent(sp.titre)}` : ""}`)}`}>Se connecter</Link>
        </div>
      )}
    </div>
  );
}
